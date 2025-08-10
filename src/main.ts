
import { ForumStatistics } from "./bot"
import config from "../config.json"
import { exit } from "process"

const debug = process.argv[2] == "--debug"
if (!debug && process.argv[2] != undefined) {
    console.log("unknown argument")
    exit()
}
console.log("Debug Mode : " + (debug ? "ON" : "OFF"));

new ForumStatistics(
    config.PrivateBot
).run(debug)

