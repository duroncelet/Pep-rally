import { SignUp } from "@clerk/nextjs";
import { accountAuthConfigured } from "../../account-config";

export default function SignUpPage() {
  return (
    <main className="auth-shell">
      <a className="auth-home" href="/">Pep Rally</a>
      {accountAuthConfigured() ? <SignUp path="/sign-up" signInUrl="/sign-in" /> : <section><h1>Accounts aren’t available here</h1><p>You can still use the free planners and keep your draft in this browser.</p><a href="/#free">Explore free Rallies →</a></section>}
    </main>
  );
}
