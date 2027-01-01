import express from 'express';
import generate from '../api/generate';
import health from '../api/health';

/** 公開先の api/ と同じ関数を、手元で動かすサーバー。処理は api/ にだけ書き、ここには書かない。 */
const app = express();
app.use(express.json());
app.all('/api/generate', generate);
app.all('/api/health', health);

export default app;
