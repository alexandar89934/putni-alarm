// NP Đerdap - API/portal nije javno dostupan.
// Implementacija se dodaje kada portal postane dostupan.
module.exports = {
  id: 'djerdap',
  name: 'NP Đerdap',
  officialUrl: 'https://www.npdjerdap.rs',
  enabled: false,

  async check(_plate) {
    return [];
  },
};