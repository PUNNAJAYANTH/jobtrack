# JobTrack: Job and Internship Application Tracker

JobTrack is a full-stack MERN web app that helps job seekers and students keep every application in one place. It stores each application's company, role, status, follow-up date and notes, and warns when a follow-up is due.

## The problem it solves

People who apply to many jobs or internships quickly lose track of where they applied, what stage each application is at, and when to follow up. JobTrack replaces scattered emails and notes with one private dashboard.

## Features

- Register and log in with a secure account (bcrypt-hashed passwords, JWT sessions)
- Add, edit and delete applications
- Five statuses: Applied, Assessment, Interview, Offer, Rejected
- Dashboard counters showing how many applications are at each status
- Search by company or role, and filter by status
- "Follow-up due" alert for applications whose follow-up date has arrived
- Server-side validation and centralised error handling
- Each user can only see and change their own data

## Technologies used

| Layer | Technology |
|---|---|
| Database | MongoDB (Atlas) with Mongoose |
| Backend | Node.js, Express 5 |
| Frontend | React 18, Vite |
| Security | JWT, bcryptjs |
| Testing | node:test, Supertest |

## Application architecture

```
React (Vite, port 5173)
   |  /api requests (Vite proxy)
Express API (port 5000)
   |  token check -> validation (logic.js) -> Mongoose models
MongoDB
```

```
jobtrack/
  client/src/   main.jsx, Auth.jsx, Dashboard.jsx, api.js, styles.css
  server/src/   index.js, app.js, models.js, logic.js
  server/test/  api.test.js
```

### API endpoints

| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/register | Create an account |
| POST | /api/auth/login | Log in and receive a token |
| GET | /api/applications | List the user's applications |
| POST | /api/applications | Create an application |
| PUT | /api/applications/:id | Update an application |
| DELETE | /api/applications/:id | Delete an application |

### Design decisions

- Follow-up dates are stored as `YYYY-MM-DD` text to avoid timezone shifts.
- Validation runs on the server, so the API is safe even if the browser is bypassed.
- Every database query is filtered by the logged-in user's ID taken from the verified token.
- Login returns the same message for a wrong email or password so accounts cannot be guessed.

## Setup and installation

**Requirements:** Node.js 20 or newer, and a MongoDB database (a free MongoDB Atlas cluster or a local MongoDB).

1. Clone the repository:

       git clone https://github.com/PUNNAJAYANTH/jobtrack.git
       cd jobtrack

2. Set up the backend:

       cd server
       npm install
       copy .env.example .env

   On macOS or Linux use `cp .env.example .env`. Then open `server/.env` and set:

       MONGO_URI=your MongoDB connection string
       JWT_SECRET=any long random text
       PORT=5000
       CLIENT_URL=http://localhost:5173

3. Set up the frontend:

       cd ../client
       npm install

## Running the application

Use two terminals.

    # Terminal 1: backend
    cd server
    npm run dev

    # Terminal 2: frontend
    cd client
    npm run dev

Open http://localhost:5173, create an account and add your first application.

## Testing

    cd server
    npm test

The 4 automated tests cover input validation, rejection of bad statuses and impossible dates, protection of routes without a token, and 400 responses for bad input. They do not need a database.

Manual workflows tested in the browser:

- [ ] Register, log out, log in
- [ ] Add, edit and delete an application
- [ ] Follow-up due alert appears for today's date
- [ ] Search and status filter work
- [ ] Blank company or role shows an error
- [ ] A second account cannot see the first account's data

## Known limitations

- No automated database or UI tests
- No pagination, so all applications load at once
- No password reset, email verification or login rate limiting
- The token is stored in localStorage, which is exposed if the site has an XSS flaw
- Follow-up alerts appear only when the app is open (no email or push reminders)

## Screenshots

**FILL IN:** replace these with your real file names from the `screenshots` folder.

![Login page](screenshots/login.png)
![Dashboard](screenshots/dashboard.png)
![Follow-up due alert](screenshots/follow-up.png)
![Passing tests](screenshots/tests.png)

## AI development experience

The initial project scaffold was generated with Claude (Anthropic). I then ran, tested and reviewed it myself and can explain it. I used **CodeZero**, the Frigga Cloud VS Code extension, for the four tasks below.

| # | Task | What I asked CodeZero | What I verified myself | Outcome |
|---|---|---|---|---|
| 1 | Understand the login flow | Asked how login works and which files and functions are involved | Searched `jwt.sign`, `jwt.verify` and `bcrypt.compare` in `server/src/app.js` and `localStorage` in `client/src/main.jsx` | The answer matched the code |
| 2 | Trace "add application" end to end | Asked it to trace the feature from the Add button to the database | Followed the path by hand through `Dashboard.jsx`, `api.js`, `vite.config.js`, `app.js`, `logic.js` and `models.js` | Matched, except it said `run()` makes the API call, when `save()` passes the call into `run()` |
| 3 | Data privacy between users | Asked how one user is prevented from seeing or deleting another user's applications | Found `user: req.userId` in the create, list, update and delete code | The answer matched; ownership is enforced on the server |
| 4 | Review for bugs and weak points | Asked for the top 3 edge cases or bugs in `Dashboard.jsx` and `logic.js` | Checked each point against the code | Duplicate submission is a real weakness (listed as a known limitation). I rejected the date-format point because `en-CA` produced correct `YYYY-MM-DD` dates in my testing |

**Limitation:** CodeZero reported the repository as "not indexed", so it used file search instead of its code graph for these answers.

**Changes made by me:** I added a Clear button to the search box in `Dashboard.jsx` and tested it in the browser. This was not done through CodeZero.