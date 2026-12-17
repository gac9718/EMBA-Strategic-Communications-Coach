# EMBA Strategic Communications Coach

Your personal course coach, with Professor Brian Hanssen (NYU Stern, MCOM-GB 2105).

Students upload their feedback documents and reflections, chat with the coach, see their key area to work on, and generate a course report with actions for the next few weeks, 6 months and 12 months. The coach runs on Claude.

## How it works

- `index.html`: the whole page.
- `api/claude.js`: a small server helper that holds the course's Claude API key, so students never need one.
- Students type a **class code** once per device. Their documents, chats and report are saved in their own browser only.

## Setting it up on Vercel (one time)

1. **Claude API key.** Sign in at https://platform.claude.com, add credit under Billing, set a monthly spend limit, and create an API key under API keys. Keep it private.
2. **Vercel.** Sign up at https://vercel.com with your GitHub account. Choose **Add New → Project**, import this repository, and leave the build settings as they are.
3. **Settings.** Before deploying, open **Environment Variables** and add:
   - `ANTHROPIC_API_KEY`: the key from step 1
   - `CLASS_CODE`: the code you'll give students, for example `STERN2027` (letter case doesn't matter)
4. Select **Deploy**. Vercel gives you a link like `https://emba-strategic-communications-coach.vercel.app` to share with students.

To change the class code later, edit `CLASS_CODE` in Vercel, then redeploy. Students will be asked for the new code.

## Notes

- Never put the API key in this repository: it is public.
- Usage is billed to the Claude API account in step 1.
- The same page also runs as a Claude artifact on claude.ai, where each student signs in to Claude instead of using a class code.
