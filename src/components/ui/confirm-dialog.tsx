"use client";

import { Modal } from "@heroui/react";
import { AppButton } from "@/components/ui/button";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  isPending?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel = "Confirm",
  danger = false,
  isPending = false,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Modal>
      <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
        <Modal.Container>
          <Modal.Dialog>
            <Modal.Header>
              <Modal.Heading>{title}</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <p className="text-[15px] text-ink-soft">{description}</p>
            </Modal.Body>
            <Modal.Footer>
              <AppButton variant="secondary" onPress={onClose} isDisabled={isPending}>
                Keep it
              </AppButton>
              <AppButton
                variant={danger ? "danger" : "primary"}
                onPress={onConfirm}
                isPending={isPending}
              >
                {confirmLabel}
              </AppButton>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
