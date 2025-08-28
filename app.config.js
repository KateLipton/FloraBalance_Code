import 'dotenv/config';

const appJson = require('./app.json');

export default {
  expo: {
    ...appJson.expo,
    owner: 'kate_lipton',
    icon: './assets/icon.png',
    extra: {
      ...appJson.expo.extra,
      SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
      SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
      eas: {
        projectId: '7ddf4af2-cdc7-44af-bda9-044a116c00b7',
      },
    },
  },
};
