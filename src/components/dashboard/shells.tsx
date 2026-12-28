"use client";

import {
  BadgeDollarSign,
  ClipboardList,
  FolderTree,
  Heart,
  LayoutGrid,
  ListPlus,
  MessageSquare,
  Package,
  ShoppingBag,
  Star,
  Store,
  Tag,
  Users,
  UserRound,
  Wallet,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

interface ShellProps {
  userName: string;
  userEmail?: string;
  avatarUrl?: string;
  sellerStatus?: string;
  children: React.ReactNode;
}

const iconClass = "h-5 w-5 shrink-0";

export function UserDashboardShell(props: ShellProps) {
  return (
    <DashboardShell
      {...props}
      role="user"
      accountLabel="Buyer account"
      navItems={[
        { href: "/dashboard/user", label: "Overview", icon: <LayoutGrid className={iconClass} aria-hidden /> },
        { href: "/dashboard/user/wishlist", label: "My wishlist", icon: <Heart className={iconClass} aria-hidden /> },
        { href: "/dashboard/user/orders", label: "My orders", icon: <ClipboardList className={iconClass} aria-hidden /> },
        { href: "/dashboard/user/reviews", label: "My reviews", icon: <Star className={iconClass} aria-hidden /> },
        { href: "/dashboard/user/become-seller", label: "Become a seller", icon: <Store className={iconClass} aria-hidden /> },
        { href: "/dashboard/user/profile", label: "Profile", icon: <UserRound className={iconClass} aria-hidden /> },
      ]}
    />
  );
}

export function SellerDashboardShell(props: ShellProps) {
  return (
    <DashboardShell
      {...props}
      role="seller"
      accountLabel="Seller account"
      navItems={[
        { href: "/dashboard/seller", label: "Overview", icon: <LayoutGrid className={iconClass} aria-hidden /> },
        // Pending sellers don't get the seller sidebar wishlist (they use
        // the buyer wishlist page instead — see user layout exception).
        ...(props.sellerStatus === "approved"
          ? [{ href: "/dashboard/seller/wishlist", label: "My wishlist", icon: <Heart className={iconClass} aria-hidden /> }]
          : []),
        { href: "/dashboard/seller/listings", label: "My listings", icon: <Package className={iconClass} aria-hidden /> },
        { href: "/dashboard/seller/listings/create", label: "Create listing", icon: <ListPlus className={iconClass} aria-hidden /> },
        { href: "/dashboard/seller/sales", label: "My sales", icon: <BadgeDollarSign className={iconClass} aria-hidden /> },
        { href: "/dashboard/seller/purchases", label: "My purchases", icon: <ShoppingBag className={iconClass} aria-hidden /> },
        { href: "/dashboard/seller/profile", label: "Profile", icon: <UserRound className={iconClass} aria-hidden /> },
      ]}
    />
  );
}

export function AdminDashboardShell(props: ShellProps) {
  return (
    <DashboardShell
      {...props}
      role="admin"
      accountLabel="Admin account"
      navItems={[
        { href: "/dashboard/admin", label: "Overview", icon: <LayoutGrid className={iconClass} aria-hidden /> },
        { href: "/dashboard/admin/users", label: "Users", icon: <Users className={iconClass} aria-hidden /> },
        { href: "/dashboard/admin/sellers", label: "Sellers", icon: <Store className={iconClass} aria-hidden /> },
        { href: "/dashboard/admin/listings", label: "Listings", icon: <Tag className={iconClass} aria-hidden /> },
        { href: "/dashboard/admin/categories", label: "Categories", icon: <FolderTree className={iconClass} aria-hidden /> },
        { href: "/dashboard/admin/orders", label: "Orders", icon: <ClipboardList className={iconClass} aria-hidden /> },
        { href: "/dashboard/admin/transactions", label: "Transactions", icon: <Wallet className={iconClass} aria-hidden /> },
        { href: "/dashboard/admin/reviews", label: "Reviews", icon: <MessageSquare className={iconClass} aria-hidden /> },
        { href: "/dashboard/admin/profile", label: "Profile", icon: <UserRound className={iconClass} aria-hidden /> },
      ]}
    />
  );
}
