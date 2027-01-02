import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppContextProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { PrivateRoute, RoleRoute } from './assets/components/RouteGuard';
import MainLayout from './assets/components/Layout/MainLayout';
import SmeDashboard from './pages/SmeDashboard';
import SmeAdvisor from './pages/SmeAdvisor';
import BankOfficerDashboard from './pages/BankOfficerDashboard';
import Reports from './pages/ReportsWorkspace';
import TechAdvisor from './pages/TechAdvisor';
import BusinessStartAdvisor from './pages/BusinessStartAdvisor';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import PilotRestrictedPage from './pages/PilotRestrictedPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import SmeMonitoring from './pages/SmeMonitoring';
import OpportunityPublisher from './pages/OpportunityPublisher';
import OpportunityHub from './pages/OpportunityHub';
import BusinessActivities from './pages/BusinessActivities';
import AddProduct from './pages/AddProduct';
import EditProduct from './pages/EditProduct';
import BusinessStock from './pages/BusinessStock';
import BankerApplications from './pages/BankerApplications';
import AdminUsersPage from './pages/AdminUsersPage';
import AdminCategoriesPage from './pages/AdminCategoriesPage';
import AdminAnalyticsPage from './pages/AdminAnalyticsPage';
import ElevataBotPage from './pages/ElevataBotPage';
import BusinessProfilePage from './pages/BusinessProfilePage';
import SmeTrainingManager from './pages/SmeTrainingManager';
import BankerTrainingManager from './pages/BankerTrainingManager';
import BankerRepaymentsLedger from './pages/BankerRepaymentsLedger';
import SmeApplications from './pages/SmeApplications';
import SmeRepayments from './pages/SmeRepayments';
import Home from './pages/Home';
import FeedbackPage from './pages/FeedbackPage';
import QuickActions from './pages/QuickActions';
import TermsPage from './pages/TermsPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';

function App() {
  return (
    <AuthProvider>
      <AppContextProvider>
        <Router>
          <Routes>
            {/* Public authentication screens */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Public landing page */}
            <Route path="/home" element={<Home />} />

            {/* Public legal pages */}
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />

            {/* Protected application layout */}
            <Route element={<PrivateRoute />}>
              <Route path="/pilot-restricted" element={<PilotRestrictedPage />} />
              <Route path="/" element={<MainLayout />}>
                <Route index element={<Navigate to="/quick-actions" replace />} />
                <Route path="dashboard" element={<SmeDashboard />} />
                <Route path="quick-actions" element={<QuickActions />} />
                <Route path="profile" element={<BusinessProfilePage />} />
                <Route path="opportunity-hub" element={<OpportunityHub />} />
                <Route path="my-applications" element={<SmeApplications />} />
                <Route path="applications" element={<SmeApplications />} />
                <Route path="repayments" element={<SmeRepayments />} />
                <Route path="my-repayments" element={<SmeRepayments />} />
                <Route path="trainings" element={<SmeTrainingManager />} />
                <Route path="training-manager" element={<SmeTrainingManager />} />
                <Route path="activities" element={<BusinessActivities />} />
                <Route path="business-activities" element={<BusinessActivities />} />
                <Route path="sales" element={<BusinessActivities defaultTab="sales" />} />
                <Route path="expenses" element={<BusinessActivities defaultTab="cash_out" />} />
                <Route path="add-product" element={<AddProduct />} />
                <Route path="stock" element={<BusinessStock />} />
                <Route path="stock/:productId/edit" element={<EditProduct />} />
                <Route path="reports" element={<Reports />} />
                <Route path="advisor" element={<SmeAdvisor />} />
                <Route path="tech-advisor" element={<TechAdvisor />} />
                <Route path="business-advisor" element={<BusinessStartAdvisor />} />
                <Route path="feedback" element={<FeedbackPage />} />
                <Route path="ai-bot" element={<ElevataBotPage />} />

                {/* Restricted banker route - gate to ADMIN/FI users */}
                <Route element={<RoleRoute allowedRoles={['ADMIN', 'FINANCIAL_INSTITUTION']} />}>
                  <Route path="banker" element={<BankOfficerDashboard />} />
                  <Route path="banker/publisher" element={<OpportunityPublisher />} />
                  <Route path="banker/trainings" element={<BankerTrainingManager />} />
                  <Route path="banker/training-manager" element={<BankerTrainingManager />} />
                  <Route path="banker/applications" element={<BankerApplications />} />
                  <Route path="banker/repayments" element={<BankerRepaymentsLedger />} />
                  <Route path="banker/ledger" element={<BankerRepaymentsLedger />} />
                  <Route path="banker/feedback" element={<FeedbackPage />} />
                  <Route path="banker/monitoring" element={<SmeMonitoring />} />
                </Route>

                {/* Restricted Admin user and category management */}
                <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
                  <Route path="admin/users" element={<AdminUsersPage />} />
                  <Route path="admin/categories" element={<AdminCategoriesPage />} />
                  <Route path="admin/feedback" element={<FeedbackPage />} />
                  <Route path="admin/analytics" element={<AdminAnalyticsPage />} />
                </Route>
              </Route>
            </Route>
          </Routes>
        </Router>
      </AppContextProvider>
    </AuthProvider>
  );
}

export default App;
