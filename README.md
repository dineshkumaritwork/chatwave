# ChatWave

A real-time chat app with phone number sign-up, media sharing and status stories.

> Based on [RamlaHussain458/HeyChat-Chat-Application](https://github.com/RamlaHussain458/HeyChat-Chat-Application) by Ramla Hussain, released under the MIT License. Renamed and polished by Vazir Singh.

## Screenshots

<p>
  <img src="docs/er-diagram.png" width="220" />
  <img src="docs/screenshots/splash-screen.png" width="220" />
  <img src="docs/screenshots/signup-1.png" width="220" />
  <img src="docs/screenshots/signup-num-verify.png" width="220" />
  <img src="docs/screenshots/otp-screen.png" width="220" />
  <img src="docs/screenshots/signup-3-addprofile.png" width="220" />
</p>

## Features

- Sign up and sign in with a one-time code
- Chat list and real-time one-to-one chat over WebSockets
- Stories with photo upload

## Tech stack

React Native 0.81, Expo SDK 54, TypeScript, React Navigation, NativeWind, Java EE 8 backend with WebSockets, MySQL

## Getting started

```bash
cd frontend
npm install
npx expo start
```

The backend is a Java EE app in `backend/`. See the configuration section in `docs/PROJECT_NOTES.md`.

Full setup details, architecture notes and scripts are in [docs/PROJECT_NOTES.md](docs/PROJECT_NOTES.md).

## Credits

This app started from [RamlaHussain458/HeyChat-Chat-Application](https://github.com/RamlaHussain458/HeyChat-Chat-Application) by Ramla Hussain. Thanks to the original author for publishing it under the MIT License.

## License

MIT. See [LICENSE](LICENSE). The original copyright notice is kept as the license requires.
