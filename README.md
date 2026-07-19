<p align="center">
  <img src="https://img.shields.io/badge/Node.js-v18+-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-v5-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/AWS_S3-Cloud_Storage-FF9900?style=for-the-badge&logo=amazon-s3&logoColor=white" alt="AWS S3" />
  <img src="https://img.shields.io/badge/License-ISC-blue?style=for-the-badge" alt="License" />
</p>

# ☁️ CloudVault — AWS Cloud Storage App

**CloudVault** is a full-stack web application that enables users to create profiles and securely upload media files (images) to **Amazon S3** cloud storage. It features a modern, dark-themed UI with animated backgrounds, drag-and-drop uploads, a user gallery, and real-time S3 bucket monitoring.

---

## ✨ Features

- **User Profile Management** — Create user profiles with name, email, phone, bio, and a profile photo.
- **AWS S3 Integration** — All uploaded images are stored directly on Amazon S3 with pre-signed URL access.
- **Drag & Drop Upload** — Intuitive drag-and-drop interface with live image preview before upload.
- **Media Gallery** — Upload additional media files per user and view them in a responsive gallery grid.
- **Cloud Storage Dashboard** — Real-time view of all objects in your S3 bucket with file sizes and timestamps.
- **Modern Dark UI** — Glassmorphism design, animated background particles, smooth transitions, and Inter typography.
- **Toast Notifications** — Non-intrusive success/error feedback on all operations.
- **Responsive Design** — Fully responsive layout for desktop and mobile devices.

---

## 🏗️ Tech Stack

| Layer      | Technology                                                        |
| ---------- | ----------------------------------------------------------------- |
| **Frontend** | HTML5, Vanilla CSS, Vanilla JavaScript                          |
| **Backend**  | Node.js, Express v5                                             |
| **Storage**  | AWS S3 (via `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`) |
| **Upload**   | Multer (in-memory storage → streamed to S3)                     |
| **Utilities**| `uuid` for unique IDs, `dotenv` for environment config, `cors`  |

---

## 📁 Project Structure

```
CloudVault/
├── server.js              # Express backend — API routes, S3 client, Multer config
├── package.json           # Dependencies and scripts
├── .env                   # Environment variables (AWS credentials, port)
├── .gitignore             # Ignored files (node_modules, .env, uploads)
└── public/                # Static frontend assets
    ├── index.html         # Main HTML — all UI sections (hero, upload, gallery, storage)
    ├── styles.css         # Complete design system — dark theme, animations, responsive
    └── app.js             # Frontend logic — API calls, drag-drop, modals, toasts
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18 or higher
- **npm** (comes with Node.js)
- An **AWS Account** with:
  - An S3 bucket created
  - An IAM user with `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject`, and `s3:ListBucket` permissions

### 1. Clone the Repository

```bash
git clone https://github.com/<your-username>/CloudVault.git
cd CloudVault
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root:

```env
# AWS Configuration
AWS_ACCESS_KEY_ID=your_access_key_id
AWS_SECRET_ACCESS_KEY=your_secret_access_key
AWS_REGION=your_aws_region
AWS_S3_BUCKET_NAME=your_bucket_name

# Server Configuration
PORT=3000
```

### 4. Run the Application

```bash
npm start
```

The server will start at **http://localhost:3000**.

---

## 📡 API Reference

### Health Check

```
GET /api/health
```

Returns server status and timestamp.

### Users

| Method   | Endpoint                        | Description                                 |
| -------- | ------------------------------- | ------------------------------------------- |
| `POST`   | `/api/users`                    | Create a user profile with optional photo   |
| `GET`    | `/api/users`                    | List all users (refreshes pre-signed URLs)  |
| `DELETE` | `/api/users/:userId`            | Delete a user and their S3 objects          |
| `POST`   | `/api/users/:userId/media`      | Upload additional media for a specific user |

### Storage

```
GET /api/storage
```

Lists all objects in the configured S3 bucket.

### Request/Response Examples

**Create User (POST `/api/users`)**

```
Content-Type: multipart/form-data

Fields:
  fullName*  — string
  email*     — string
  phone      — string (optional)
  bio        — string (optional)
  photo      — file   (optional, max 10MB, image types only)
```

**Supported Image Formats:** JPEG, PNG, GIF, WebP, SVG

---

## 🔐 AWS IAM Policy

Ensure your IAM user has the following permissions on your S3 bucket:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::your-bucket-name/*"
    },
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::your-bucket-name"
    }
  ]
}
```

---

## ⚠️ Important Notes

- **In-memory storage** — User profiles are stored in memory and will reset on server restart. For production, integrate a database (e.g., MongoDB, PostgreSQL).
- **Pre-signed URLs** — Photo URLs expire after **1 hour**. They are automatically refreshed when the user list is fetched.
- **File size limit** — Maximum upload size is **10MB** per file.
- **Security** — Never commit your `.env` file. AWS credentials should be kept secret. The `.gitignore` already excludes it.

---

## 📜 License

This project is licensed under the **ISC License**.
