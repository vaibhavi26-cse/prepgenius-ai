import { BrowserRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./routes/ProtectedRoute";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/Auth/LoginPage";
import SignupPage from "./pages/Auth/SignupPage";
import ForgotPasswordPage from "./pages/Auth/ForgotPasswordPage";
import DashboardPage from "./pages/DashboardPage";
import LearningHubPage from "./pages/LearningHubPage";
import PlacementHubPage from "./pages/PlacementHubPage";
import FloatingAIAssistant from "./components/FloatingAIAssistant";
import ResumeAnalyzerPage from "./pages/ResumeAnalyzerPage";

import ProfilePage from "./pages/ProfilePage";
import MockInterviewPage from "./pages/MockInterviewPage";
import StudyPlanPage from "./pages/StudyPlanPage";
import ResetPasswordPage from "./pages/Auth/ResetPasswordPage";
import AdminRoute from "./routes/AdminRoute";
import AdminOnlyRoute from "./routes/AdminOnlyRoute";
import AdminGamesPage from "./pages/AdminGamesPage";
import AdminPlatformPage from "./pages/AdminPlatformPage";
import AdminUsersPage from "./pages/AdminUsersPage";
import AdminContentPage from "./pages/AdminContentPage";
import AdminContentFormPage from "./pages/AdminContentFormPage";
import AdminCoursesPage from "./pages/AdminCoursesPage";
import GardenPage from "./pages/GardenPage";
import AdminImportPage from "./pages/AdminImportPage";
import DoubtsPage from "./pages/DoubtsPage";
import GamesPage from "./pages/GamesPage";
import AdminOverviewPage from "./pages/AdminOverviewPage";
import AdminMLPage from "./pages/AdminMLPage";
import AdminStudentsPage from "./pages/AdminStudentsPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import AdminStudentDetailPage from "./pages/AdminStudentDetailPage";
import AdminDoubtsPage from "./pages/AdminDoubtsPage";

const App = () => {
return (
    <BrowserRouter>
      <FloatingAIAssistant />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
  path="/mock-interview"
  element={
    <ProtectedRoute>
      <MockInterviewPage />
    </ProtectedRoute>
  }
/>
        

        <Route
          path="/learning"
          element={
            <ProtectedRoute>
              <LearningHubPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/study-plan"
          element={
            <ProtectedRoute>
              <StudyPlanPage />
            </ProtectedRoute>
          }
        />
                <Route
          path="/garden"
          element={
            <ProtectedRoute>
              <GardenPage />
            </ProtectedRoute>
          }
        />

        <Route path="/leaderboard" element={<ProtectedRoute><LeaderboardPage /></ProtectedRoute>} />

        <Route
          path="/placement"
          element={
            <ProtectedRoute>
              <PlacementHubPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/resume"
          element={
            <ProtectedRoute>
              <ResumeAnalyzerPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/admin/content"
          element={
            <AdminRoute>
              <AdminContentPage />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/content/new"
          element={
            <AdminRoute>
              <AdminContentFormPage />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/content/:id/edit"
          element={
            <AdminRoute>
              <AdminContentFormPage />
            </AdminRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        
                <Route
          path="/admin/courses"
          element={
            <AdminRoute>
              <AdminCoursesPage />
            </AdminRoute>
          }
        />
                <Route
          path="/admin/import"
          element={
            <AdminRoute>
              <AdminImportPage />
            </AdminRoute>
          }
        />
        <Route
          path="/games"
          element={
            <ProtectedRoute>
              <GamesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doubts"
          element={
            <ProtectedRoute>
              <DoubtsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/doubts"
          element={
            <AdminRoute>
              <AdminDoubtsPage />
            </AdminRoute>
          }
        />
        <Route path="/admin/overview" element={<AdminRoute><AdminOverviewPage /></AdminRoute>} />
        <Route path="/admin/students" element={<AdminRoute><AdminStudentsPage /></AdminRoute>} />
        <Route path="/admin/students/:id" element={<AdminRoute><AdminStudentDetailPage /></AdminRoute>} />
        <Route path="/admin/ml" element={<AdminOnlyRoute><AdminMLPage /></AdminOnlyRoute>} />
      <Route path="/admin/games" element={<AdminOnlyRoute><AdminGamesPage /></AdminOnlyRoute>} />
        <Route path="/admin/platform" element={<AdminOnlyRoute><AdminPlatformPage /></AdminOnlyRoute>} />
        <Route path="/admin/users" element={<AdminOnlyRoute><AdminUsersPage /></AdminOnlyRoute>} />
        </Routes>
    </BrowserRouter>
  );
};

export default App;
