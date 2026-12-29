import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { isStaffUser } from "../Admin/admin/adminPermissions";
import AddressBookCard from "../components/profile/AddressBookCard";
import ChangePasswordCard from "../components/profile/ChangePasswordCard";
import LoyaltyWalletCard from "../components/profile/LoyaltyWalletCard";
import ProfileDetailsCard from "../components/profile/ProfileDetailsCard";
import { useAuth } from "../context/AuthContext";
import usePageTitle from "../hooks/usePageTitle";
import { getCurrentUser, getWalletBalance } from "../services/api";
import "../css/StorefrontPages.css";
import "../css/OrdersProfile.css";

/**
 * Customer Account page composing profile details, loyalty wallet, saved addresses, and password security.
 */
export default function ProfilePage() {
  usePageTitle("My Account");
  const { user, isAuthenticated, refreshUser, updateUserSession } = useAuth();

  const [wallet, setWallet] = useState({
    points: 0,
    cashValue: 0,
    transactions: [],
  });
  const [loadingWallet, setLoadingWallet] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) return;

    let isCancelled = false;

    async function loadAccountData() {
      try {
        setLoadingWallet(true);
        const [profileRes, walletRes] = await Promise.all([
          getCurrentUser().catch(() => null),
          getWalletBalance().catch(() => null),
        ]);

        if (isCancelled) return;
        if (profileRes?.user) {
          updateUserSession(profileRes.user);
        }
        if (walletRes) {
          setWallet({
            points: walletRes.points ?? 0,
            cashValue: walletRes.cashValue ?? 0,
            transactions: Array.isArray(walletRes.transactions)
              ? walletRes.transactions
              : [],
          });
        }
      } finally {
        if (!isCancelled) {
          setLoadingWallet(false);
        }
      }
    }

    loadAccountData();

    return () => {
      isCancelled = true;
    };
  }, [isAuthenticated, updateUserSession]);

  if (!isAuthenticated) {
    return <Navigate to="/login?redirect=/profile" replace />;
  }

  return (
    <main className="sf-page">
      <div className="sf-page-head">
        <div>
          <h1>My Account</h1>
          <p className="sf-muted">
            Manage your profile, saved addresses, password security, and loyalty
            rewards.
          </p>
        </div>

        {isStaffUser(user) && (
          <Link to="/admin" className="sf-btn sf-btn-primary">
            <ShieldCheck size={16} aria-hidden="true" />
            Open Admin Dashboard
          </Link>
        )}
      </div>

      <div className="sf-two-col">
        <ProfileDetailsCard
          key={user?._id || user?.email || "profile"}
          user={user}
          onProfileSaved={() => refreshUser().catch(() => {})}
        />

        <LoyaltyWalletCard wallet={wallet} loading={loadingWallet} />
      </div>

      <div className="sf-two-col">
        <AddressBookCard user={user} onUserUpdated={updateUserSession} />
        <ChangePasswordCard userEmail={user?.email || ""} />
      </div>
    </main>
  );
}
