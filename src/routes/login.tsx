import { createFileRoute } from "@tanstack/react-router";
import { SignInCard } from "@/components/auth/SignInCard";

export const Route = createFileRoute("/login")({ component: Login });

function Login() {
  return (
    <main className="grid min-h-screen place-items-center bg-bg p-6 text-fg">
      <SignInCard />
    </main>
  );
}
