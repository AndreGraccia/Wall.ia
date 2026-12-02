// React Router 7 uses TextEncoder, which the jsdom of Jest 27 (react-scripts 5) does not expose. Node has it.
import { TextDecoder, TextEncoder } from 'util';

Object.assign(global, { TextEncoder, TextDecoder });
