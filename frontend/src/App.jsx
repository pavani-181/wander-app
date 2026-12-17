import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Suspense, lazy, useEffect, useState } from "react";
import { AuthProvider } from "./context/AuthContext";
import { BookmarkProvider } from "./context/BookmarkContext";
import { ToastProvider } from "./components/Toast";
import PageNav from "./components/PageNav";
import ProtectedRoute from "./components/ProtectedRoute";
import { LoginPage, SignupPage, ForgotPasswordPage, ResetPasswordPage } from "./pages/AuthPages";
import { featuredPlaces } from "./data/places";

const planDefaults = {
  budget: { min: 10000, max: 50000 },
  types: ["beach"],
  month: "January",
  activities: "yes",
  companions: "Couple",
};

const HomePage        = lazy(() => import("./pages/HomePage"));
const DestinationsPage= lazy(() => import("./pages/DestinationsPage"));
const PlaceDetailPage = lazy(() => import("./pages/PlaceDetailPage"));
const PlannerPage     = lazy(() => import("./pages/PlannerPage"));
const TripsPage       = lazy(() => import("./pages/TripsPage"));
const BlogsPage       = lazy(() => import("./pages/BlogsPage"));
const BlogDetailPage  = lazy(() => import("./pages/BlogDetailPage"));
const ProfilePage     = lazy(() => import("./pages/ProfilePage"));
const AdminLayout           = lazy(() => import("./admin/AdminLayout"));
const AdminDashboard        = lazy(() => import("./admin/AdminDashboard"));
const AdminDestinations     = lazy(() => import("./admin/AdminDestinations"));
const AdminDestinationForm  = lazy(() => import("./admin/AdminDestinationForm"));
const AdminBlogs            = lazy(() => import("./admin/AdminBlogs"));
const AdminBlogForm         = lazy(() => import("./admin/AdminBlogForm"));
const AdminUsers            = lazy(() => import("./admin/AdminUsers"));
const AdminReviews          = lazy(() => import("./admin/AdminReviews"));
const AdminComments         = lazy(() => import("./admin/AdminComments"));
const AdminPhotos           = lazy(() => import("./admin/AdminPhotos"));
const AdminAnalytics        = lazy(() => import("./admin/AdminAnalytics"));

function PageShell({ children }) {
  return (
    <>
      <PageNav />
      <div className="page-fade">{children}</div>
    </>
  );
}

function PageLoader() {
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:"60vh", background:"#f5f0e8" }}>
      <div className="spinner" />
    </div>
  );
}

export default function App() {
  const [planForm, setPlanForm]           = useState(planDefaults);
  const [recommendations, setRecommendations] = useState([]);
  const [currentSlide, setCurrentSlide]   = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % featuredPlaces.length);
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  return (
    <BrowserRouter>
      {/* ToastProvider must be outermost so useToast() works everywhere */}
      <ToastProvider>
        <AuthProvider>
          <BookmarkProvider>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Auth pages — no nav */}
                <Route path="/login"          element={<LoginPage />} />
                <Route path="/signup"         element={<SignupPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password/:token" element={<ResetPasswordPage />} />


                {/* Admin panel */}
                <Route path="/admin" element={<ProtectedRoute adminOnly={true}><AdminLayout /></ProtectedRoute>}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="destinations"          element={<AdminDestinations />} />
                  <Route path="destinations/new"      element={<AdminDestinationForm />} />
                  <Route path="destinations/:id/edit" element={<AdminDestinationForm />} />
                  <Route path="blogs"         element={<AdminBlogs />} />
                  <Route path="blogs/new"     element={<AdminBlogForm />} />
                  <Route path="blogs/:id/edit"element={<AdminBlogForm />} />
                  <Route path="users"    element={<AdminUsers />} />
                  <Route path="reviews"  element={<AdminReviews />} />
                  <Route path="comments" element={<AdminComments />} />
                  <Route path="photos"   element={<AdminPhotos />} />
                  <Route path="analytics"element={<AdminAnalytics />} />
                </Route>

                {/* Main app */}
                <Route path="/" element={<PageShell><HomePage currentSlide={currentSlide} onSlideChange={setCurrentSlide} /></PageShell>} />
                <Route path="/destinations" element={<PageShell><DestinationsPage /></PageShell>} />
                <Route path="/destinations/:slug" element={<PageShell><PlaceDetailPage /></PageShell>} />
                <Route path="/plan" element={<PageShell><PlannerPage form={planForm} setForm={setPlanForm} recommendations={recommendations} setRecommendations={setRecommendations} /></PageShell>} />
                <Route path="/trips"   element={<PageShell><TripsPage /></PageShell>} />
                <Route path="/blogs"   element={<PageShell><BlogsPage /></PageShell>} />
                <Route path="/blogs/:slug" element={<PageShell><BlogDetailPage /></PageShell>} />
                <Route path="/profile" element={<PageShell><ProfilePage /></PageShell>} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BookmarkProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
