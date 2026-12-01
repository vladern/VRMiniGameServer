import { buildYogaServer } from '../src/graphql/yoga.js';

const yoga = buildYogaServer();

export const config = {
  api: {
    bodyParser: false,
  },
};

export default yoga;
