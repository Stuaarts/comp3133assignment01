require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { graphqlHTTP } = require('express-graphql');
const jwt = require('jsonwebtoken');

const connectDatabaseUnique = require('./config/db');
const schemaUnique = require('./graphql/typeDefs');

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.use(express.static('public'));

function decodeAuthTokenUnique(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) return null;

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'defaultsecret');
    return payload;
  } catch (err) {
    return null;
  }
}

app.use(
  '/graphql',
  graphqlHTTP((req) => {
    const user = decodeAuthTokenUnique(req);

    return {
      schema: schemaUnique,
      graphiql: true,
      context: { user },
      customFormatErrorFn: (err) => ({
        message: err.message,
        path: err.path,
      }),
    };
  })
);

app.get('/', (req, res) => {
  res.sendFile(`${__dirname}/../public/index.html`);
});

const PORT = process.env.PORT || 4000;

connectDatabaseUnique()
  .then(() => {
    app.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(`Server running at http://localhost:${PORT}`);
      // eslint-disable-next-line no-console
      console.log(`GraphQL endpoint at http://localhost:${PORT}/graphql`);
    });
  })
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });

