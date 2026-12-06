import { useState, useEffect } from "react";
import { getGameQuestions } from "../../services/api";

// loads a fresh random set of admin-managed questions for a game
export default function useQuestions(game) {
  const [state, setState] = useState({ loading: true, error: "", questions: [], settings: null });
  useEffect(() => {
    let alive = true;
    getGameQuestions(game)
      .then((r) => alive && setState({ loading: false, error: "", questions: r.data.questions, settings: r.data.settings }))
      .catch((e) =>
        alive && setState({ loading: false, error: e.response?.data?.message || "Could not load questions.", questions: [], settings: null })
      );
    return () => {
      alive = false;
    };
  }, [game]);
  return state;
}
