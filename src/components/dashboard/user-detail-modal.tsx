"use client";

import { Modal } from "@heroui/react";
import { useAdminUserDetail } from "@/features/admin/hooks";
import { UserDetailPanel } from "@/components/dashboard/user-detail-panel";
import { ErrorState } from "@/components/ui/states";
import { AppButton } from "@/components/ui/button";

/** Full user info (same content as Admin → Users → View) in a modal. */
export function UserDetailModal({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { data: detail, isLoading, isError, refetch } = useAdminUserDetail(userId);

  return (
    <Modal isOpen onOpenChange={(open) => !open && onClose()}>
      <Modal.Trigger className="hidden" aria-hidden tabIndex={-1} />
      <Modal.Backdrop>
        <Modal.Container size="lg">
          <Modal.Dialog>
            <Modal.Header>
              <Modal.Heading className="break-words">{detail ? detail.user.name : "User details"}</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <div className="max-h-[75vh] overflow-y-auto pr-1">
                {isLoading ? (
                  <p className="text-sm text-ink-soft">Loading user details…</p>
                ) : isError || !detail ? (
                  <ErrorState message="This user could not be loaded." onRetry={() => void refetch()} />
                ) : (
                  <div className="grid grid-cols-1 gap-5 text-sm lg:grid-cols-[280px_1fr]">
                    <UserDetailPanel detail={detail} />
                  </div>
                )}
              </div>
            </Modal.Body>
            <Modal.Footer>
              <AppButton variant="secondary" onPress={onClose}>Close</AppButton>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
