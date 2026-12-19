import { createArcade } from '../src/composition-root.js';
import { buildYogaServer } from '../src/infrastructure/graphql/yoga.js';

const yoga = buildYogaServer(createArcade());

export const config = {
  api: {
    bodyParser: false,
  },
};

export default yoga;
