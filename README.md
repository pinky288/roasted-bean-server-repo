# The Roasted Bean – Backend Server

This is the server-side repository for The Roasted Bean. It manages the database, authentication verification, and API endpoints for the coffee shop application.

Server API Base URL: https://roasted-bean-server-repo.vercel.app (Example)

## Features
- RESTful API: Structured endpoints for Users, Menu, and Cart management.
- JWT Authentication: Secure token-based authorization for protected routes.
- Admin Verification: Middleware to verify administrator privileges.
- Database Integration: Scalable data management with MongoDB.
- CORS Configuration: Secure cross-origin resource sharing for the frontend.

## Tech Stack
- Node.js
- Express.js
- MongoDB
- JSON Web Token (JWT)
- Dotenv
- Cors

## API Endpoints
- GET /menu - Retrieve all menu items.
- POST /carts - Add items to the cart.
- GET /users/admin/:email - Check if a user is an administrator.
- PATCH /users/admin/:id - Update user role to admin.

## Installation and Setup
1. Clone the repository:
   git clone https://github.com/pinky288/roasted-bean-server-repo.git

2. Install dependencies:
   npm install

3. Create a .env file in the root directory:
   DB_USER=your_mongodb_username
   DB_PASS=your_mongodb_password
   ACCESS_TOKEN_SECRET=your_jwt_secret

4. Start the server:
   node index.js (or npm start)

## Project Challenges
Deploying to Vercel presented challenges with serverless function timeouts and MongoDB connectivity. I resolved these by optimizing the database connection logic and ensuring environment variables were correctly configured in the Vercel dashboard.

Developed by Kazi Jannatul Ferdaus
