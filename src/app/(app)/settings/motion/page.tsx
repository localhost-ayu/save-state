import type { Metadata } from "next";
import { Page } from "@/components/page";
import { MotionForm } from "@/features/motion/components/motion-form";

export const metadata: Metadata = { title: "Movimento" };

export default function MotionPage() {
  return (
    <Page>
      <MotionForm />
    </Page>
  );
}
