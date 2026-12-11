import { SignIn } from "@clerk/nextjs";
import { accountAuthConfigured } from "../../account-config";

export default function SignInPage() {
  return (
    <main className="auth-shell">
      <a className="auth-home" href="/">Pep Rally</a>
      {accountAuthConfigured() ? <SignIn path="/sign-in" signUpUrl="/sign-up" /> : <section><h1>Accounts aren’t available here</h1><p>You can still use the free planners and keep your draft in this browser.</p><a href="/#free">Explore free Rallies →</a></section>}
    </main>
  );
}
