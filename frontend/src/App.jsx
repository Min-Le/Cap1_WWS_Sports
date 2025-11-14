import React, { Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Login from "./pages/Auth/login";
import Feed from "./pages/Social/Feed";
import Messages from "./pages/Social/Messages";
import ChatBox from "./pages/Social/ChatBox";  
import Connections from "./pages/Social/Connection"; 
import Discover from "./pages/Social/Discover";
import Profile from "./pages/Social/Profile";
import CreatePost from "./pages/Social/CreatePost";
import Settings from "./pages/Shared/Settings";
import Terms from "./pages/Shared/Terms";
import Archive from "./pages/Shared/Archive";
// Owner/Admin scaffolding removed
const PostDetail = React.lazy(() => import("./pages/Social/PostDetail.jsx"));
import useAuth from "./hooks/useAuth";
import Layout from "./pages/Shared/Layout";
import AdminLayout from "./pages/Admin/AdminLayout";
import AdminDashboard from "./pages/Admin/Dashboard";
import ManageAccounts from "./pages/Admin/ManageAccounts";
import ManageBookings from "./pages/Admin/ManageBookingsNew";
import OwnerLayout from "./pages/Owner/OwnerLayout";
import OwnerDashboard from "./pages/Owner/Dashboard";
import OwnerBookings from "./pages/Owner/Bookings";
import BookingCancellations from "./pages/Owner/BookingCancellations";
import Customers from "./pages/Owner/Customers";
import OwnerFacilities from "./pages/Owner/Facilities";
import FacilitiesDetail from "./pages/Owner/FacilitiesDetail";
import FacilitiesFieldsList from "./pages/Owner/FacilitiesFieldsList";
import {Toaster} from 'react-hot-toast';
import Loading from "./components/Shared/Loading";
import SanList from "./pages/Sport/SanList";
import SanDetail from "./pages/Sport/SanDetail";
import Booking from "./pages/Sport/Booking.jsx";
import MyBookings from "./pages/Sport/MyBookings.jsx";
import Livestreams from "./pages/Livestream/Livestreams";
import LiveRooms from "./pages/Livestream/LiveRooms";

const App = () => {
  const { user, isLoading } = useAuth();
  
  // Show loading until auth is checked
  if (isLoading) {
    return <Loading />;
  }

  const roles = Array.isArray(user && user.roles) ? user.roles : [];
  const roleNames = roles.map(r => (r.roleName || r.RoleName || '').toString().toLowerCase());
  const isAdmin = roleNames.some(rn => rn.includes('admin'));
  const isOwner = roleNames.some(rn => rn.includes('owner') || rn.includes('host'));

  return (
    <>
      <Toaster position="top-center" reverseOrder={false} />
      <Routes>
        {!user ? (
          // Not authenticated: send to login for any path
          <Route path="*" element={<Login />} />
        ) : (
          // Authenticated routes
          <>
            {isAdmin && (
              <Route path="admin/*" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="accounts" element={<ManageAccounts />} />
                <Route path="bookings" element={<ManageBookings />} />
              </Route>
            )}
            {isOwner && (
              <Route path="owner/*" element={<OwnerLayout />}>
                <Route index element={<OwnerDashboard />} />
                <Route path="bookings" element={<OwnerBookings />} />
                <Route path="bookings/cancellations" element={<BookingCancellations />} />
                <Route path="customers" element={<Customers />} />
                <Route path="facilities" element={<OwnerFacilities />} />
                <Route path="facilities/field/:fieldId" element={<FacilitiesDetail />} />
                <Route path="facilities/:facilityId/fields" element={<FacilitiesFieldsList />} />
                {/* legacy/alt path used by OwnerSidebar */}
                <Route path="courts" element={<OwnerFacilities />} />
                <Route path="settings" element={<Settings />} />
              </Route>
            )}

            {/* Main application layout and routes */}
            <Route path="/" element={<Layout />}>
              <Route index element={<Feed />} />
              <Route path="feed" element={<Feed />} />
              <Route path="messages" element={<Messages />} />
              <Route path="messages/:userId" element={<ChatBox />} />
              <Route path="connections" element={<Connections />} />
              <Route path="discover" element={<Discover />} />
              <Route path="profile" element={<Profile />} />
              <Route path="profile/:profileId" element={<Profile />} />
              <Route path="create-post" element={<CreatePost />} />
              <Route path="livestreams" element={<Livestreams />} />
              <Route
                path="post/:postId"
                element={
                  <Suspense fallback={<Loading />}>
                    <PostDetail />
                  </Suspense>
                }
              />
              <Route path="settings" element={<Settings />} />
              <Route path="terms" element={<Terms />} />
              <Route path="archive" element={<Archive />} />

              {/* Booking routes */}
              <Route path="sanlist" element={<SanList />} />
              <Route path="san-list" element={<SanList />} />
              <Route path="san/:sanId" element={<SanDetail />} />
              <Route path="booking" element={<Booking />} />
              <Route path="my-bookings" element={<MyBookings />} />

              {/* Livestream */}
              <Route path="live-rooms" element={<LiveRooms />} />
            </Route>
          </>
        )}
      </Routes>
    </>
  );
};

export default App;