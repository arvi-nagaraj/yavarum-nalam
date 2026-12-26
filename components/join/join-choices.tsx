import { SubmitButton } from "@/components/ui/submit-button";
import { joinWithGoogle } from "@/server/access/sign-in-actions";
import { isDemoSignIn } from "@/server/config";
import { joinWithoutAccount, joinWithThisLogin } from "@/server/family/join-actions";
import { phrases } from "@/shared/phrases/en";

const { join } = phrases;

type JoinChoicesProps = { token: string; personName: string; isSignedIn: boolean };

export function JoinChoices({ token, personName, isSignedIn }: JoinChoicesProps) {
  const isDemo = isDemoSignIn();

  if (isSignedIn) {
    return (
      <form action={joinWithThisLogin.bind(null, token)}>
        <SubmitButton isWide>{join.joinNow(personName)}</SubmitButton>
      </form>
    );
  }

  return (
    <>
      {!isDemo && (
        <form action={joinWithGoogle.bind(null, token)}>
          <SubmitButton isWide>{join.withGoogle}</SubmitButton>
        </form>
      )}
      <form action={joinWithoutAccount.bind(null, token)}>
        <SubmitButton isWide look={isDemo ? "main" : "second"}>
          {join.withoutAccount}
        </SubmitButton>
      </form>
      <p className="small yn-muted yn-center">{join.onThisPhone}</p>
    </>
  );
}
