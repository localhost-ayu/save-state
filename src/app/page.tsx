import { LoginForm } from "@/features/auth/components/login-form";
import { Landing } from "@/features/landing/components/landing";

export default function HomePage() {
  return <Landing login={<LoginForm />} />;
}
