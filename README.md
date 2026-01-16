# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS
- Supabase (backend and edge functions)
- Resend (inbound email processing)

## Supabase Edge Functions

This project uses Supabase Edge Functions for server-side logic. Edge functions are written in TypeScript/Deno and run on Supabase's infrastructure.

### Prerequisites

1. Install the Supabase CLI:
   ```sh
   # macOS
   brew install supabase/tap/supabase
   
   # Or using npm
   npm install -g supabase
   ```

2. Login to Supabase:
   ```sh
   supabase login
   ```

3. Link your project (if not already linked):
   ```sh
   cd supabase
   supabase link --project-ref <your-project-ref>
   ```

### Creating a New Supabase Edge Function
   ```sh
   cd supabase
   supabase functions new <function-name>
   ```
   
   This creates a new directory at `supabase/functions/<function-name>/` with an `index.ts` file.

## Environment Variables

The following environment variables are required for the email-to-journal feature:

- `RESEND_API_KEY`: Your Resend API key for accessing the Resend API
- `RESEND_WEBHOOK_SECRET`: The webhook secret from Resend for verifying webhook signatures
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key (for server-side operations)

These should be set in your Supabase Edge Function environment variables via the Supabase Dashboard or CLI.

## Testing

To run tests for the email webhook handler:

```sh
# Navigate to the supabase directory
cd supabase

# Run the tests (requires network access to download dependencies)
deno task test
```

The test file (`supabase/functions/receiving-journal-email/index.test.ts`) uses a testable version of the handler that accepts mocked dependencies, making it easy to test without requiring actual Resend or Supabase connections.

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
