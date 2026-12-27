import { leaderboard } from '../server/scores.mjs'
import { blobStore } from '../server/blob.mjs'
export default leaderboard(blobStore('leaderboard/top25.json'))
