import 'dotenv/config';
import app from './index';

const port = Number(process.env.PORT ?? 8787);
app.listen(port, () => console.log(`Origami API ready on ${port}`));
