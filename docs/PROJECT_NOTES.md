> These are the original project notes from [RamlaHussain458/HeyChat-Chat-Application](https://github.com/RamlaHussain458/HeyChat-Chat-Application), kept for reference with the app renamed.

# ChatWave

ChatWave is a real-time mobile messaging application. The client is built with React Native (Expo) and the server is a Java EE web application using Servlets, WebSockets, Hibernate and MySQL. Users register with a phone number, verify it through an SMS one-time password, add contacts, exchange messages and media in real time, and share status stories.

<p align="center">
  <img src="../docs/screenshots/splash-screen.png" width="220" alt="ChatWave splash screen" />
</p>

## Table of Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Configuration Reference](#configuration-reference)
- [Troubleshooting](#troubleshooting)
- [Security Notes](#security-notes)
- [Roadmap](#roadmap)
- [Author](#author)
- [License](#license)

## Features

- Phone-number registration with a country picker and SMS OTP verification (notify.lk gateway)
- Sign-in, profile setup with avatar upload, and account deletion
- Contact management by phone number
- One-to-one real-time messaging over WebSockets, with chat list and message history
- Media sharing in conversations: images, videos, documents and files
- Status stories: create, view and delete, with text or media content
- Settings and profile screens

## Screenshots

<table>
  <tr>
    <td align="center"><img src="../docs/screenshots/signup-1.png" width="180" alt="Sign up screen" /><br /><sub>Sign up</sub></td>
    <td align="center"><img src="../docs/screenshots/signup-num-verify.png" width="180" alt="Verify number screen" /><br /><sub>Verify number</sub></td>
    <td align="center"><img src="../docs/screenshots/otp-screen.png" width="180" alt="OTP entry screen" /><br /><sub>OTP</sub></td>
    <td align="center"><img src="../docs/screenshots/signup-3-addprofile.png" width="180" alt="Add profile photo screen" /><br /><sub>Add profile</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="../docs/screenshots/sign-in.png" width="180" alt="Sign in screen" /><br /><sub>Sign in</sub></td>
    <td align="center"><img src="../docs/screenshots/all-chats.png" width="180" alt="All chats screen" /><br /><sub>All chats</sub></td>
    <td align="center"><img src="../docs/screenshots/single-chat-screen.png" width="180" alt="Conversation screen" /><br /><sub>Conversation</sub></td>
    <td align="center"><img src="../docs/screenshots/new-contact.png" width="180" alt="New contact screen" /><br /><sub>New contact</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="../docs/screenshots/stories.png" width="180" alt="Stories screen" /><br /><sub>Stories</sub></td>
    <td align="center"><img src="../docs/screenshots/create-story.png" width="180" alt="Create story screen" /><br /><sub>Create story</sub></td>
    <td align="center"><img src="../docs/screenshots/view-story.png" width="180" alt="View story screen" /><br /><sub>View story</sub></td>
    <td align="center"><img src="../docs/screenshots/myprofile.png" width="180" alt="My profile screen" /><br /><sub>My profile</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="../docs/screenshots/settings-screen.png" width="180" alt="Settings (dark theme) screen" /><br /><sub>Settings</sub></td>
    <td></td><td></td><td></td>
  </tr>
</table>

## Tech Stack

| Layer | Technology |
|-------|------------|
| Mobile client | React Native 0.81, Expo SDK 54, TypeScript, React Navigation 7, NativeWind 4 |
| Real-time transport | WebSocket (client API and Java `@ServerEndpoint`) |
| Backend | Java 8, Java EE 8, Servlets, Java WebSocket API, Gson |
| Persistence | Hibernate 4.3.1, MySQL 8 |
| Application server | GlassFish 5 |
| Development tools | Apache NetBeans, Apache Ant |
| SMS gateway | notify.lk REST API |

## Architecture

```
+--------------------+    HTTP: auth, OTP, profile, uploads     +---------------------------+
|  React Native app  | ---------------------------------------> |  GlassFish                |
|  (Expo, frontend/) |                                          |   - Servlets              |
|                    | <------ WebSocket: /ChatWave/chat ------> |   - ChatEndPoint (WS)     |
+--------------------+                                          |   - Hibernate -> MySQL    |
                                                                +---------------------------+
```

**HTTP servlets** handle request/response operations: `UserController`, `SignInController`, `OtpController`, `ProfileController`, `MediaUploadServlet`, `DeleteAccountController`.

**WebSocket endpoint** (`/ChatWave/chat`) carries JSON messages discriminated by a `type` field: `get_chat_list`, `get_single_chat`, `send_message`, `get_friend_data`, `get_all_users`, `save_new_contact`, `get_stories`, `upload_story`, `delete_story`, `set_user_profile` and `PING`.

### Database

Tables are generated automatically by Hibernate (`hbm2ddl.auto = update`). Only the empty `hey_chat` schema must exist beforehand.

![ChatWave entity relationship diagram](../docs/er-diagram.png)

## Project Structure

```
ChatWave-Chat-Application/
├── frontend/                       React Native (Expo) client
│   ├── App.tsx
│   ├── app.json
│   ├── .env.example                copy to .env
│   ├── android/                    native Android project
│   └── src/
│       ├── api/                    HTTP service calls
│       ├── components/             shared components, auth and user context
│       ├── screens/                application screens
│       ├── socket/                 WebSocket provider and feature hooks
│       ├── theme/
│       ├── util/
│       └── config.ts               backend URLs, read from .env
├── backend/                        Java EE web application (NetBeans project)
│   ├── build.xml
│   ├── lib/                        bundled JAR libraries
│   ├── config/
│   │   └── chatwave.properties.example
│   ├── src/java/
│   │   ├── controller/             servlets
│   │   ├── socket/                 WebSocket endpoint and services
│   │   ├── entity/                 Hibernate entities
│   │   ├── dto/
│   │   ├── util/                   AppConfig, HibernateUtil, UploadStorage
│   │   └── hibernate.cfg.xml.example   copy to hibernate.cfg.xml
│   └── web/
│       ├── WEB-INF/glassfish-web.xml
│       ├── index.html
│       ├── media/                  runtime uploads (not tracked)
│       └── profile-images/         runtime uploads (not tracked)
└── docs/                           screenshots and ER diagram
```

Uploaded files are created at runtime under `media/{image,video,document,file,story}/<userId>/` and `profile-images/<userId>/`. These directories are excluded from version control and are created automatically by the server.

## Getting Started

Setting up ChatWave takes six steps. Each step ends with a **Check** so you know it worked before moving on.

| # | Step | Where |
|---|------|-------|
| 1 | [Clone the repository](#1-clone-the-repository) | terminal |
| 2 | [Create the database](#2-create-the-database) | MySQL |
| 3 | [Configure the backend](#3-configure-the-backend) | `~/.chatwave/chatwave.properties` |
| 4 | [Set up GlassFish 5 in NetBeans](#4-set-up-glassfish-5-in-netbeans) | NetBeans |
| 5 | [Run the backend](#5-run-the-backend) | NetBeans |
| 6 | [Run the mobile app](#6-run-the-mobile-app) | `frontend/` |

### Prerequisites

- Node.js 18 or later and npm
- JDK 8
- Apache NetBeans
- GlassFish 5 (Java EE 8 compatible; the code uses `javax.*` packages)
- MySQL 8
- ngrok, or a device on the same network as the development machine
- An Android emulator or device, or an iOS simulator
- A notify.lk account for OTP delivery (provides the API key and sender ID)

> The mobile app uses `expo-dev-client` and must be run as a development build. It does not run in Expo Go.

### 1. Clone the repository

```bash
git clone https://github.com/YOUR-GITHUB-USERNAME/chatwave.git
cd ChatWave-Chat-Application
```

**Check:** the folder contains `backend/`, `frontend/` and `docs/`.

### 2. Create the database

```sql
CREATE DATABASE hey_chat CHARACTER SET utf8mb4;
```

Only the empty schema is needed. Hibernate creates the tables on first run.

**Check:** `SHOW DATABASES;` lists `hey_chat`.

### 3. Configure the backend

Real credentials are never stored in the repository. The backend reads them from a `chatwave.properties` file in your home directory. Create it from the provided template:

```bash
# Windows (PowerShell)
mkdir $HOME\.chatwave
copy backend\config\chatwave.properties.example $HOME\.chatwave\chatwave.properties

# Linux / macOS
mkdir -p ~/.chatwave
cp backend/config/chatwave.properties.example ~/.chatwave/chatwave.properties
```

Open the copied file and set at least:

| Key | What to enter |
|-----|---------------|
| `chatwave.db.user` / `chatwave.db.password` | Your MySQL login (the template contains the placeholder `change-me`) |
| `chatwave.public.base.url` | The address your phone or emulator uses to reach the backend (see [Connecting the app to the backend](#connecting-the-app-to-the-backend)) |
| `chatwave.notify.*` | Your notify.lk credentials (see [Getting notify.lk credentials](#getting-notifylk-credentials)). Without them no OTP is sent |

Settings are resolved in this order: JVM option, environment variable, configuration file, built-in default. All keys are described in the [configuration reference](#configuration-reference).

#### Getting notify.lk credentials

ChatWave verifies phone numbers by sending a one-time password (OTP) by SMS through [notify.lk](https://www.notify.lk). You need your own account, because credentials are not included in the repository.

1. Create an account at notify.lk and log in.
2. From your dashboard, copy your **User ID** and **API Key** (found in the API settings).
3. Note your **Sender ID**. For testing you can keep the default `NotifyDEMO`, or use your own approved sender ID.
4. Put the values in `chatwave.properties`:

```properties
chatwave.notify.user.id=<your user id>
chatwave.notify.api.key=<your api key>
chatwave.notify.sender.id=NotifyDEMO
```

Without these values the backend still starts, but no OTP message is sent, so sign-up cannot be completed. Keep these values private and never commit them.

#### Create `hibernate.cfg.xml`

The repository includes `hibernate.cfg.xml.example` as a template. The real `hibernate.cfg.xml` is excluded from version control, and the backend needs it to start.

1. Go to `backend/src/java/`.
2. Copy `hibernate.cfg.xml.example`.
3. Rename the copy to `hibernate.cfg.xml`. Keep the original example file unchanged.

```bash
# Windows (PowerShell)
copy backend\src\java\hibernate.cfg.xml.example backend\src\java\hibernate.cfg.xml

# Linux / macOS
cp backend/src/java/hibernate.cfg.xml.example backend/src/java/hibernate.cfg.xml
```

The `YOUR_DB_USERNAME` and `YOUR_DB_PASSWORD` placeholders in the copy can stay as they are. `HibernateUtil` overrides the connection URL, user and password with the values from `chatwave.properties` (through `AppConfig`).

**Check:** when the backend starts (step 5), the GlassFish log shows `[AppConfig] Loaded settings from ...`. If it shows `No config file at ...`, the properties file is in the wrong place.

### 4. Set up GlassFish 5 in NetBeans

ChatWave uses Java EE 8 APIs, so it needs a compatible application server. GlassFish 5 requires JDK 8.

1. Install JDK 8 and GlassFish 5.
2. In Apache NetBeans, open **Window → Services**.
3. Right-click **Servers** and choose **Add Server**.
4. Select **GlassFish Server**, browse to your GlassFish 5 installation directory and finish the wizard.

**Check:** GlassFish Server appears under **Servers** in the Services window.

### 5. Run the backend

1. Open the `backend/` folder as a project in NetBeans.
2. In the project properties, select **GlassFish 5** as the server.
3. Build and run the project. It deploys with the context path `/ChatWave` on port 8080.

All required libraries are included in `backend/lib/`, so nothing needs to be downloaded or added manually.

<details>
<summary>Bundled libraries</summary>

gson-2.10.1, antlr-2.7.7, c3p0-0.9.2.1, dom4j-1.6.1, ehcache-core-2.4.3, hibernate-core, hibernate-entitymanager, hibernate-c3p0, hibernate-ehcache and hibernate-commons-annotations (all 4.3.1.Final), javassist-3.18.1-GA, jboss-logging-3.1.3.GA, jboss-transaction-api_1.2_spec-1.0.0.Final, mchange-commons-java-0.2.3.4, mysql-connector-j-8.4.0, slf4j-api and slf4j-simple 1.6.1

</details>

**Check:**
- `http://localhost:8080/ChatWave/` opens in your browser.
- The `hey_chat` database now contains the tables `user`, `chat`, `friend_list` and `status_story`.
- The log shows `[UploadStorage] Upload directory: ...`.

### Connecting the app to the backend

The phone or emulator must be able to reach your backend. Choose one option and use the **same address** in `chatwave.public.base.url` (backend) and `EXPO_PUBLIC_API_URL` (frontend):

| Option | Address | Notes |
|--------|---------|-------|
| ngrok tunnel (works for any device) | `https://your-subdomain.ngrok-free.app` | Run `ngrok http 8080`. Uses `wss://` for the WebSocket |
| Same Wi-Fi network | `http://<your-LAN-IP>:8080` | Allow port 8080 through your firewall. Uses `ws://` |
| Android emulator | `http://10.0.2.2:8080` | `10.0.2.2` is the emulator's alias for your computer. Uses `ws://` |

Restart the backend after changing `chatwave.public.base.url`, because media links are built from it.

### 6. Run the mobile app

```bash
cd frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Set the backend address in `frontend/.env`:

```env
EXPO_PUBLIC_API_URL=https://your-subdomain.ngrok-free.app
```

Use the host only, without a trailing slash and without `/ChatWave`. The client derives `<host>/ChatWave` for HTTP requests and `wss://<host>/ChatWave/chat` for the WebSocket (see `src/config.ts`). A plain `http://` address results in a `ws://` WebSocket.

Build and start the development client:

```bash
npx expo run:android        # or: npx expo run:ios
```

For subsequent sessions, and after any change to `.env`:

```bash
npx expo start -c
```

**Check:** the splash screen appears, then the sign-up screen. If the app cannot connect, see [Troubleshooting](#troubleshooting).

## Configuration Reference

### Backend (`chatwave.properties`)

| Key | Description |
|-----|-------------|
| `chatwave.db.url` | JDBC URL of the MySQL database |
| `chatwave.db.user` | Database user |
| `chatwave.db.password` | Database password |
| `chatwave.public.base.url` | Public URL of the server, used when building media links |
| `chatwave.notify.user.id` | notify.lk user ID |
| `chatwave.notify.api.key` | notify.lk API key |
| `chatwave.notify.sender.id` | notify.lk sender ID (default `NotifyDEMO`) |
| `chatwave.upload.dir` | Upload directory. Set as a JVM option or as the `CHATWAVE_UPLOAD_DIR` environment variable. Defaults to `~/chatwave-uploads` outside the NetBeans development layout. |

Every key can also be supplied as a JVM option (`-Dchatwave.db.password=...`) or an environment variable (`CHATWAVE_DB_PASSWORD`).

### Frontend (`.env`)

| Variable | Description |
|----------|-------------|
| `EXPO_PUBLIC_API_URL` | Backend host, for example an ngrok URL or `http://<LAN-IP>:8080` |
| `EXPO_PUBLIC_APP_OWNER` | Display name of the app owner |
| `EXPO_PUBLIC_APP_VERSION` | Application version string |

## Troubleshooting

| Symptom | Resolution |
|---------|------------|
| App cannot connect, or the WebSocket closes immediately | Verify `EXPO_PUBLIC_API_URL`, confirm ngrok is running, and restart Expo with `npx expo start -c` |
| `Initial SessionFactory creation failed` | Confirm that `hibernate.cfg.xml` exists (copied from the `.example` file), check the database URL, user and password in `chatwave.properties`, and confirm the `hey_chat` schema exists |
| OTP message is not received | Verify the notify.lk credentials and check the GlassFish log |
| Peer-dependency errors during `npm install` | Keep the `.npmrc` file (`legacy-peer-deps=true`) in `frontend/` |
| Uploaded images do not load | Check the `[UploadStorage] Upload directory:` log line and `chatwave.public.base.url` |

## Security Notes

- `.env`, `chatwave.properties` and `hibernate.cfg.xml` are excluded from version control. Only the `*.example` templates are tracked.
- `EXPO_PUBLIC_*` variables are embedded in the application bundle. Do not store secrets in them.
- Screenshots in `docs/` have phone numbers masked.
- `show_sql` is enabled in `hibernate.cfg.xml` for development and should be disabled in production.

## Roadmap

- Group conversations
- Push notifications
- Message read receipts
- Voice and video calling

## Author

Built by [Ramla Hussain](https://github.com/RamlaHussain458).

## License

This project is licensed under the MIT License. See the `LICENSE` file for details.
