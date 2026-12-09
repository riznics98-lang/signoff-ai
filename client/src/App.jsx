import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import ClientDashboard from './pages/ClientDashboard';
import FreelancerDashboard from './pages/FreelancerDashboard';
import FreelancerProfile from './pages/FreelancerProfile';
import PostProject from './pages/PostProject';
import ProjectDetails from './pages/ProjectDetails';
import CompareProposals from './pages/CompareProposals';
import ProjectWorkspace from './pages/ProjectWorkspace';
import PaymentsReviews from './pages/PaymentsReviews';
import AdminDashboard from './pages/AdminDashboard';
import ManagerReports from './pages/ManagerReports';

export default function App() {
  return (
    <AuthProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/client-dashboard" replace />} />
          <Route path="/client-dashboard" element={<ClientDashboard />} />
          <Route path="/freelancer-dashboard" element={<FreelancerDashboard />} />
          <Route path="/freelancers" element={<FreelancerProfile />} />
          <Route path="/freelancers/:freelancerId" element={<FreelancerProfile />} />
          <Route path="/post-project" element={<PostProject />} />
          <Route path="/projects/:projectId" element={<ProjectDetails />} />
          <Route path="/projects/:projectId/proposals" element={<CompareProposals />} />
          <Route path="/projects/:projectId/workspace" element={<ProjectWorkspace />} />
          <Route path="/payments-reviews" element={<PaymentsReviews />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/reports" element={<ManagerReports />} />
          <Route path="*" element={<Navigate to="/client-dashboard" replace />} />
        </Routes>
      </Layout>
    </AuthProvider>
  );
}
