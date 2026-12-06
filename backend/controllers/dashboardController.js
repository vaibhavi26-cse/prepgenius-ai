import Content from "../models/Content.js";
import UserProgress from "../models/UserProgress.js";
import QuizAttempt from "../models/QuizAttempt.js";
import MockTestAttempt from "../models/MockTestAttempt.js";
import Enrollment from "../models/Enrollment.js";

const COUNTED_TYPES = ["note", "quiz", "mcq", "mockTest", "video"];

export const getDashboardOverview = async (req, res) => {
  try {
    const userId = req.user._id;

    // only courses the student has joined
    const enrollments = await Enrollment.find({ user: userId }).populate(
      "course",
      "slug title"
    );
    const mine = enrollments.filter((e) => e.course);
    const slugs = mine.map((e) => e.course.slug);

    const items = await Content.find({
      subject: { $in: slugs },
      type: { $in: COUNTED_TYPES },
    }).select("_id");
    const ids = items.map((i) => i._id);
    const totalItems = ids.length;

    const completedRead = await UserProgress.countDocuments({
      user: userId,
      content: { $in: ids },
    });
    const attemptedQuizIds = await QuizAttempt.distinct("content", {
      user: userId,
      content: { $in: ids },
    });
    const attemptedTestIds = await MockTestAttempt.distinct("content", {
      user: userId,
      content: { $in: ids },
    });

    const completedItems =
      completedRead + attemptedQuizIds.length + attemptedTestIds.length;
    const overallProgressPercent =
      totalItems > 0
        ? Math.min(100, Math.round((completedItems / totalItems) * 100))
        : 0;

    // ── Resume: the course visited most recently ──
    let resume = null;
    const visited = mine
      .filter((e) => e.lastVisit?.at)
      .sort((a, b) => b.lastVisit.at - a.lastVisit.at)[0];

    if (visited) {
      let item = null;
      if (visited.lastVisit.content) {
        item = await Content.findById(visited.lastVisit.content).select(
          "subject module title type"
        );
      }
      resume = {
        subject: visited.course.slug,
        courseTitle: visited.course.title,
        contentId: item?._id || null,
        type: item?.type || null,
        module: item?.module || null,
        title: item?.title || null,
        visitedAt: visited.lastVisit.at,
      };
    } else {
      // fallback: last thing they marked as done, inside an enrolled course
      const lastProgress = await UserProgress.findOne({
        user: userId,
        content: { $in: ids },
      })
        .sort({ createdAt: -1 })
        .populate({ path: "content", select: "subject module title type" });

      if (lastProgress?.content) {
        const c = lastProgress.content;
        const en = mine.find((e) => e.course.slug === c.subject);
        resume = {
          subject: c.subject,
          courseTitle: en?.course.title || null,
          contentId: c._id,
          type: c.type,
          module: c.module || null,
          title: c.title || null,
          visitedAt: lastProgress.createdAt,
        };
      }
    }

    res.status(200).json({ success: true, overallProgressPercent, resume });
  } catch (error) {
    console.error("getDashboardOverview error:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to load dashboard overview." });
  }
};