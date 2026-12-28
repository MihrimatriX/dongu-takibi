import { registerRootComponent } from 'expo';
import { App } from './src/App';
import { startBackground } from './src/background';

/* Widget'ın ve bildirimin düğmesi uygulama kapalıyken de çalışsın diye burada, ekrandan önce başlar. */
startBackground();
registerRootComponent(App);
