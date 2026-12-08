const cloud = require('./utils/cloud')

App({
  onLaunch() {
    const cloudStatus = cloud.init()
    this.globalData.cloudStatus = cloudStatus
  },
  globalData: {
    cloudStatus: null
  }
})
