import 'react-native-gesture-handler';
import 'react-native-reanimated'; // 👈 must be imported before anything else using reanimated
import './global.css'; // 👈 your Tailwind CSS file (if used)

import { registerRootComponent } from 'expo';
import App from './App';

// Ensures that whether you run in Expo Go or a native build, setup is correct
registerRootComponent(App);
