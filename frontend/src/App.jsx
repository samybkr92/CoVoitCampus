import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { Layout } from "./components/Layout";
import { LogoSplash } from "./components/LogoSplash";
import { I18nProvider } from "./i18n/I18nContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LandingPage } from "./pages/LandingPage";
import { ExploreRidesPage } from "./pages/ExploreRidesPage";
import { RideDetailPage } from "./pages/RideDetailPage";
import { PublishRidePage } from "./pages/PublishRidePage";
import { MyRidesPage } from "./pages/MyRidesPage";
import { MyBookingsPage } from "./pages/MyBookingsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";

export default function App() {
  return (
    <I18nProvider>
      <ThemeProvider>
        <LogoSplash />
        <BrowserRouter>
          <ToastProvider>
            <AuthProvider>
              <Layout>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/explore" element={<ExploreRidesPage />} />
                  <Route path="/rides" element={<ExploreRidesPage />} />
                  <Route path="/rides/:rideId" element={<RideDetailPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />

                  <Route
                    path="/publish"
                    element={
                      <ProtectedRoute role="driver">
                        <PublishRidePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/rides/:rideId/edit"
                    element={
                      <ProtectedRoute role="driver">
                        <PublishRidePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/my-rides"
                    element={
                      <ProtectedRoute role="driver">
                        <MyRidesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/my-bookings"
                    element={
                      <ProtectedRoute role="passenger">
                        <MyBookingsPage />
                      </ProtectedRoute>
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
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Layout>
            </AuthProvider>
          </ToastProvider>
        </BrowserRouter>
      </ThemeProvider>
    </I18nProvider>
  );
}
