import { SubmitButton } from "@/components/ui/submit-button";
import { startGoogleSignIn } from "@/server/access/sign-in-actions";
import { phrases } from "@/shared/phrases/en";

const { signIn } = phrases;

/** Other buttons on the page can send this form by its ID. */
export const SIGN_IN_FORM_ID = "sign-in";

type SignInFormProps = { problem?: string | string[]; next?: string | string[] };

/** "next" is the page someone wanted before they were asked to sign in. */
export function SignInForm({ problem, next }: SignInFormProps) {
  return (
    <form id={SIGN_IN_FORM_ID} action={startGoogleSignIn} className="flex flex-col gap-4">
      {problem && (
        <p role="alert" className="body-strong">
          {problem === "connection" ? signIn.noConnection : signIn.failed}
        </p>
      )}
      {typeof next === "string" && <input type="hidden" name="next" value={next} />}
      <div>
        <SubmitButton look="onHeader">{signIn.continueWithGoogle}</SubmitButton>
      </div>
    </form>
  );
}
