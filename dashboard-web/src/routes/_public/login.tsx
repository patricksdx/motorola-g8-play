import { createRoute, useNavigate } from "@tanstack/react-router";
import LoginScreen from "@/components/auth/login-screen";
import { Route as publicRoute } from "./route";

export const Route = createRoute({
  getParentRoute: () => publicRoute,
  path: "/login",
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  return <LoginScreen onAuthenticated={() => void navigate({ to: "/" })} />;
}
