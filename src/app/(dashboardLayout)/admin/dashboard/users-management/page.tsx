"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/lib/authClient";
import {
  userService,
  AdminUserRecord,
  AppUserRole,
} from "@/services/user.services";
import { getApiErrorMessage } from "@/lib/axios/httpClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Search,
  ShieldCheck,
  Trash2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { AiMSNationInlineLoader } from "@/components/shared/AimsNationLoading";

export default function UsersManagementPage() {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;

  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await userService.getAllUsers();
      setUsers(Array.isArray(res) ? res : []);
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to load users."),
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleChange = async (user: AdminUserRecord, role: AppUserRole) => {
    if (busyUserId || user.id === currentUserId || user.role === role) return;

    if (
      user.role === "TEACHER" &&
      role !== "TEACHER" &&
      !window.confirm(
        `Demoting "${user.name}" from TEACHER to ${role} will automatically unassign all of their courses. Continue?`,
      )
    ) {
      return;
    }

    setBusyUserId(user.id);
    setFeedback(null);
    try {
      await userService.updateUserRole(user.id, role);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, role } : u)),
      );
      setFeedback({
        type: "success",
        text:
          user.role === "TEACHER" && role !== "TEACHER"
            ? `Updated ${user.name}'s role to ${role} and unassigned their courses.`
            : `Updated ${user.name}'s role to ${role}.`,
      });
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to update user role."),
      });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDeleteUser = async (user: AdminUserRecord) => {
    if (busyUserId || user.id === currentUserId) return;
    const confirmMessage =
      user.role === "TEACHER"
        ? `Soft-delete teacher "${user.name}" (${user.email})? This will revoke all active sessions and automatically unassign all of their courses while preserving academic history.`
        : `Soft-delete user "${user.name}" (${user.email})? This will revoke all active sessions while preserving academic history.`;

    if (!window.confirm(confirmMessage)) {
      return;
    }

    setBusyUserId(user.id);
    setFeedback(null);
    try {
      await userService.deleteUser(user.id);
      setFeedback({
        type: "success",
        text:
          user.role === "TEACHER"
            ? `Teacher "${user.name}" soft-deleted and unassigned from all courses.`
            : `User "${user.name}" soft-deleted.`,
      });
      await fetchUsers();
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiErrorMessage(error, "Failed to delete user."),
      });
    } finally {
      setBusyUserId(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <ShieldCheck className="h-7 w-7 text-primary" />
          Users &amp; Roles
        </h1>
        <p className="text-muted-foreground mt-2">
          Manage platform accounts and role assignments via dedicated
          admin-only role controls.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-md text-sm flex items-center gap-2 ${
            feedback.type === "error"
              ? "bg-red-50 border border-red-200 text-red-700"
              : "bg-green-50 border border-green-200 text-green-700"
          }`}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      <Card>
        <CardHeader className="pb-4">
          <div className="relative w-full md:w-1/3">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by name, email, or role..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardHeader>

        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-32 text-center">
                    <AiMSNationInlineLoader />
                  </TableCell>
                </TableRow>
              ) : filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="h-32 text-center text-muted-foreground"
                  >
                    No users found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => {
                  const isSelf = user.id === currentUserId;
                  const isBusy = busyUserId === user.id;

                  return (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        {user.name}
                        {isSelf && (
                          <span className="ml-2 text-xs text-primary font-semibold">
                            (You)
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {user.email}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={user.role}
                          disabled={isSelf || isBusy}
                          onValueChange={(val) =>
                            handleRoleChange(user, val as AppUserRole)
                          }
                        >
                          <SelectTrigger className="w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="STUDENT">STUDENT</SelectItem>
                            <SelectItem value="TEACHER">TEACHER</SelectItem>
                            <SelectItem value="ADMIN">ADMIN</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={isSelf || isBusy}
                          title={
                            isSelf
                              ? "Cannot delete your own admin account"
                              : "Deactivate / Delete user"
                          }
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleDeleteUser(user)}
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
