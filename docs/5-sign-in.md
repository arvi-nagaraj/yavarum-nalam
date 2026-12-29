# Sign-in and access

**All sign-in runs on Supabase Auth.** People use Google, or a private link from their family’s admin, which Supabase treats as an anonymous sign-in. We write no password or session code of our own. Signing in proves who someone is; a row in `people` decides which family they belong to and what they may do.

## Two separate questions

| Question | Answered by | Example |
| --- | --- | --- |
| Who are you? | Supabase Auth | “This is login 4f2a” |
| What may you do? | The `people` row linked to that login, and the database rules | “Arjun, member of Priya’s family” |

### What Supabase Auth does, and what we add

| Supabase Auth does | We add |
| --- | --- |
| Google sign-in | Families, people and roles |
| Anonymous sign-in for the private link | Creating, checking and using up the link |
| Login IDs, tokens and renewing them | Connecting a login to one person |
| Telling the database who is asking | Database rules that use it |

### Other Supabase methods we are not using yet

| Method | Why not now |
| --- | --- |
| Email link or code | The built-in sender allows 2 emails an hour for the whole project; more needs our own email service |
| Phone code by SMS | Needs a paid SMS provider and more setup |
| Email and password | One more password for elders to forget |

A login with no `people` row can do only two things: create a family, or accept an invite.

## Who signs in, and how

| Person | Method | Needs | Stays signed in |
| --- | --- | --- | --- |
| Priya, admin | Google | A Google account | Until she signs out |
| Arjun, member | Google, from his invite | A Google account | Until he signs out |
| Appa, member | Google, or “Join without an account” | Only his phone and the link | On that one browser |
| Paati | Never signs in | Nothing | Not applicable |
| Hackathon visitor | “Try the sample family” | Nothing | For the visit |

There are no passwords, so there is none to forget, reset or steal. The admin must use Google, because losing the admin’s access would leave the family without anyone to send links.

## Demo sign-in, for now

One setting, `SIGN_IN_MODE`, chooses how people sign in. Only `server/config.ts` reads it.

| Value | What people see |
| --- | --- |
| `demo` | **Try it without an account** makes an anonymous login at once. Google is hidden, on the landing page and on invites |
| Empty, or anything else | Google, as in the rest of this page |

- The admin of a demo family can’t come back after signing out, clearing the browser or changing phone. Settings warns about this.
- Database file 7 lets an anonymous login call `create_family`. The app still refuses it outside the demo, but someone could call the function directly. **After the demo, add a migration that brings the check back.**
- The landing page is built in advance, so on Vercel a changed value needs a new deploy.

## Flows

### Priya starts a family

1. She taps **Get started** on the landing page, chooses her language on `/welcome`, and taps **Continue with Google**. The choice is kept in a `language` cookie, which holds nothing else, and later on her row in `people`. When she signs in on another device, her saved language is used.
2. Google returns her to `/auth/callback`, and the server saves the session in secure cookies.
3. She has no family yet, so she goes to setup.
4. `create_family` makes the family and makes her its admin.

### Priya invites Appa

1. On Home, under **Not here yet**, she taps **Invite** beside his name.
2. The server makes a random 32-byte token, saves only its SHA-256 hash with a 7-day expiry, and cancels any earlier link.
3. Her phone’s share menu opens with the message and link ready, so she can send it in any app. A laptop copies the link. Our Telegram bot cannot send it, because Appa has not tapped Start yet. The full link is shown once and cannot be read again.

### Appa joins without an account

1. He taps the link, and chooses his language if this phone has none yet. `/join/[token]` then shows “Priya wants you in the family”. **Opening the page changes nothing,** because chat apps open links to build previews.
2. He reads what the family can see, and taps **Join without an account**.
3. The server checks the link is still good, then creates an anonymous Supabase login for that browser.
4. `accept_invite` connects the login to Appa and uses up the link, in one step.
5. The server sets the session cookies, and he lands on Home.

If step 4 fails, the new login stays, but it has no person, so it can read nothing. This is rare, because step 3 checks the link first. Deleting it would need the secret key, which we keep out of joining.

### Appa connects Telegram, if he wants to

1. On Home or in Your settings, he taps **Get them on Telegram too**.
2. The server makes a random 32-byte token, saves only its hash with a 15-minute expiry, and opens our bot with it.
3. He taps **Start**. The bot receives the token, and `connect_telegram` links that chat to him.

This is not a sign-in. It only tells us where to send his reminders. Without it, everything still works on Home.

### Arjun joins with Google

The same page, but **Join with Google** comes first. The token waits in a secure cookie for 10 minutes while he is at Google, then `accept_invite` runs.

### Appa changes or loses his phone

An anonymous login cannot be recovered after signing out, clearing the browser or changing phone. This is why the admin can always send a new link.

- **New phone:** Priya sends a new link. When he taps Join, the old phone stops working.
- **Lost phone:** Priya taps **Disconnect** first. The old phone sees nothing from that moment, even with a valid session, because the database no longer finds a person for that login.
- His records are untouched, because they belong to the person and not to the login.

**Sign out is in the side menu on a laptop, and on the Settings page on a phone. It asks first, with this warning for him:** “You will need a new link from Priya to come back.”

### A visitor tries the sample family

1. **Try a sample family** creates an anonymous login. Someone who already has a family goes to their own.
2. `create_sample_family` makes a made-up family for this visitor, with them as its admin, so visitors cannot disturb each other. It runs as the visitor and needs no secret key.
3. Inviting is hidden. Each kind of AI use stops at 20 a day, and papers at 3.
4. Copies older than a day are deleted when the next visitor starts one. At most 500 can exist.
5. **Start your own** signs out and opens Welcome.

## Sessions

- Supabase issues a short-lived access token and a refresh token. The app renews them as people use it.
- **Our server sets the cookies, not page scripts.** They are secure, unreadable by scripts, and limited to our site. Safari also shortens the life of cookies set by scripts to about 7 days, which would sign Appa out if he skipped a week.
- Pages for signed-in people are never cached, so one person can never be served another’s page. The same goes for the `/auth/callback` reply, because it sets the cookies.
- **`proxy.ts` renews the session** before a protected page opens, and passes the new cookies to both the page and the browser.
- **The browser’s own Supabase client doesn’t know who is signed in,** because scripts cannot read the cookies. Signed-in data therefore goes through our server.
- Signing out ends the session on that device only.
- **Back must never show a family after signing out.** The browser remembers visited pages. So signing out loads a fresh page, other open tabs reload, and Back asks the server again. See `components/access/close-after-sign-out.tsx`.

## After Google

- `/auth/callback` swaps the code from Google for a session, then opens the page the person first wanted, or `/setup`.
- That page must be one of our own protected pages. Any other address, including another website, becomes `/setup`.
- If they cancel, or the code fails, they return to `/` with “We couldn’t sign you in. Please try again.” Trying again still opens the page they first wanted.
- If Supabase cannot be reached, a signed-in person is told so on `/`. Their login is kept.

## Checking every request

1. **Verify the session.** `proxy.ts` does this before a protected page opens, and sends signed-out people to `/`. Any page or route that reads someone’s data checks again itself. The server uses `getClaims()`, which checks the token’s signature. It never trusts `getSession()`, which reads the cookie without checking it.
2. **Load the person** linked to that login. None means setup, or “ask for a new link”.
3. **Check the role** for admin actions, to give a clear message early.
4. **Run the query as that person.** The database checks the family and role again. This is the check that counts.

| Address | Needs |
| --- | --- |
| `/`, `/auth/callback`, `/join/[token]`, `/emergency` | Nothing |
| `/setup` | A login |
| `/home`, `/ask`, `/people/...`, `/records/...`, `/calls/...`, `/notebook`, `/settings` | A login linked to a person |
| Inviting, adding or disconnecting people | The admin |
| `/debug` | The developer’s login |

Emergency numbers never need a sign-in. Open pages don’t ask Supabase anything, so they still open when it is down. The one exception is `/join/[token]`, which has to look up the invite.

The list of protected pages is in `server/access/page-access.ts`. **Add every new private page there.**

## Callers that are not people

| Caller | Proves itself with | Then |
| --- | --- | --- |
| Telegram | Our secret, in the `X-Telegram-Bot-Api-Secret-Token` header | The chat ID is matched to the one person who connected it |
| Supabase Cron timers | A secret in the request header | Runs for all families |
| “Send now” button | The developer’s login | Runs for the sample family only |

A Telegram chat proves less than a login. A message can add a recap draft, tap a reminder or say “I’ll take her”. It **cannot** read medicines, invite people or change records.

## Keys

| Key | Where it lives | What it can do |
| --- | --- | --- |
| Supabase publishable key | Browser; safe to be public | Only what the database rules allow |
| Supabase secret key | Server only | Everything, so only the Telegram handler and timed jobs use it |
| Google client secret | Supabase settings | Google sign-in |
| Sarvam key | Server only | AI calls |
| Telegram bot token | Server only | Send messages and fetch voice notes. It is part of every Telegram address we call, so never log those addresses |
| Telegram webhook secret | Server only | Check that a message came from Telegram |
| Timer secret, also kept in Supabase Vault | Server only | Start the jobs |

The publishable key is visible to anyone, and anyone can create an anonymous login with it. That is safe **only because** a login without a person can read nothing. Every table must therefore have its rules on; a test fails if a new table is added without them.

## Threats

| Threat | Protection |
| --- | --- |
| Invite link forwarded to a stranger | Works once, for 7 days; the admin sees “Appa joined” and can disconnect |
| Someone else opens the link first | Appa sees “already used”; Priya disconnects and sends another |
| Guessing a token | 32 random bytes, and limited tries per address |
| Database copied | Only hashes of tokens are there |
| Member makes themselves admin | The role field cannot be changed by anyone signed in |
| Appa’s unlocked phone picked up | His phone lock protects him; the admin can disconnect it. **Accepted risk** |
| Bots creating anonymous logins | Supabase’s hourly limit, and a CAPTCHA if abused |
| Link opened in another app’s built-in browser | Google may refuse to sign in there, so the page offers “Open in your browser” |
| A sign-in link that sends people on to another website | Only our own protected pages can open after sign-in |
| A made-up or changed session cookie | The token’s signature is checked every time, so it counts as signed out |
| Fake Telegram message | The secret header check fails and nothing runs |
| Telegram link opened by someone else | It works once, for 15 minutes; a new link replaces the wrong chat |

## What people see when it goes wrong

| Code | Message | Next step |
| --- | --- | --- |
| `not_signed_in` | Please sign in to continue | Sign-in page, then back to where they were |
| `no_family` | You are not in a family yet | Start one, or ask for a link |
| `invite_invalid` | Sorry, this link doesn’t work any more | Ask Priya for a new one |
| `already_in_family` | You are already in a family | Go to Home |
| `not_allowed` | Only Priya can do this | Ask Priya |
| `disconnected` | This phone is no longer connected | Ask Priya for a new link |

Used, expired and wrong links all give the same message, so nobody can learn which tokens exist.

## Setup checklist

- [x] Google sign-in: client ID and secret, working on this computer
- [ ] Google sign-in: working on preview and live
- [ ] Google consent screen published, or judges’ accounts added as testers
- [x] Supabase: turn on Google and anonymous sign-ins
- [ ] Supabase: raise the anonymous sign-in limit to 200 an hour. It is 30 an hour per address, and all joins come from our server’s address
- [ ] Supabase: allowed return addresses for local, preview and live. We add `?next=…`, so each must end in `/auth/callback**`, not just `/auth/callback`. Test it by starting from `/notebook`
- [ ] Telegram: make two bots in BotFather, one for preview and one for live, because a bot has only one webhook address
- [ ] Telegram: set each webhook with its secret, and add a privacy policy to the bot
- [ ] Vercel: every key above, separate for preview and live
- [ ] Delete unused anonymous logins older than 30 days; Supabase does not do this itself

## Tests

**Already pass in the trial database**

- [x] A link works once, and a wrong token is refused
- [x] A login can join only one family
- [x] A member cannot invite, or change their role or another person
- [x] The token hash cannot be read, even by the admin
- [x] After joining on a new phone, the old login sees nothing
- [x] A signed-out visitor reads no medicines

**Already pass in the browser tests,** with a stand-in for Supabase

- [x] Signed-out people are sent to `/`, and open pages stay open
- [x] An outside “next” address is refused
- [x] A cancelled or failed sign-in shows the message, and trying again works
- [x] A changed session cookie is refused, and an old session is renewed
- [x] Page scripts cannot read the session

**To run on the real project**

- [x] Google sign-in works on a laptop, on this computer

- [ ] Opening a link three times without tapping Join leaves it unused
- [ ] An expired link is refused
- [ ] Google sign-in works from a link opened in a chat app on iPhone and Android
- [ ] Appa stays signed in after closing the browser and restarting the phone
- [ ] Disconnect works while the old phone is open
- [ ] Two sample visitors cannot see each other’s changes
- [ ] A wrong Telegram secret and a wrong job secret are refused
- [ ] A used or expired Telegram link connects nobody
- [ ] A page saved by one person is never shown to another

## Decisions

| Decision | Why | What it costs |
| --- | --- | --- |
| No passwords | Easier for elders; nothing to steal | A lost phone needs a new link |
| Admin must use Google | Someone must always be able to get back in | Priya needs a Google account |
| Anonymous login behind the private link | The same database rules work for everyone | Logins must be cleaned up |
| No Telegram sign-in yet | Not everyone uses Telegram, and it is more work | Later option |
| A private copy of the sample family per visitor | Judges cannot spoil each other’s demo | Copying and cleaning up |
| “Join without an account” is offered to everyone invited | Simplest for elders | Those people cannot recover access by themselves |

## Open points

- [ ] After the hackathon: handing the admin role to someone else if Priya leaves
- [ ] Whether Appa should be offered “Add Google” later, so he can recover by himself

## Sources

- [Supabase anonymous sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous): no recovery, no automatic clean-up, avoid cached pages
- [Supabase server-side sign-in for Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs): `getClaims()` and not `getSession()`
- [Supabase sign-in limits](https://supabase.com/docs/guides/auth/rate-limits): 30 anonymous sign-ins an hour per address
- [Telegram links that open a bot](https://core.telegram.org/bots/features#deep-linking) and [webhook secret](https://core.telegram.org/bots/api#setwebhook)
