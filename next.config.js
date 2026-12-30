module.exports = {
  reactStrictMode: true,
  async redirects() {
    // Pages from the retired daily-pick game.
    return [
      { source: '/matches', destination: '/my-team', permanent: false },
      { source: '/leaderboard', destination: '/standings', permanent: false },
    ];
  },
};
