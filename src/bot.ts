
import Discord from "discord.js"
import fs from "fs"


interface BotConfig {
    Token: string,
    ForumChannelIDs: string[],
    BotChannelID: string
}

export class ForumStatistics {
    token;
    forumChannelIds;
    botchannelId;
    client: Discord.Client;
    debugging: boolean = false;
    
    constructor(botConfig: BotConfig) {
        this.token = botConfig.Token;
        this.forumChannelIds = botConfig.ForumChannelIDs;
        this.botchannelId = botConfig.BotChannelID;

        this.client = new Discord.Client({ intents: [Discord.GatewayIntentBits.Guilds] })

        this.client.once(Discord.Events.ClientReady, readyClient => {
            console.log(`Ready! Logged in as ${readyClient.user.tag}`);
            this.main();
        })
    }
    
    async main() {
        do {
            console.log(new Date().toLocaleString("ja-JP"));
        
            await this.wait_create_schedule();
            const statistics_data = await this.create_statistics();
            const embed = this.create_embed(statistics_data);
        
            await this.wait_send_schedule();
            console.log("Sending ...")
            await this.send_embed(embed);
            console.log("Sending Done")
            
            await new Promise(resolve => setTimeout(resolve, 10 * 1000));
        } while (this.debugging)
    }
    
    async wait_create_schedule() {
        if (this.debugging) return;
        
        const date_now = new Date();
        console.log(date_now.toLocaleString("ja-JP"))
        const day_of_week_now = date_now.getDay();
        const wait_days = 6 - day_of_week_now; // send on Sat.
        const date_send = new Date(date_now.getFullYear(), date_now.getMonth(), date_now.getDate() + wait_days, 17, 55, 0, 0);
        const wait_time = (date_send.getTime() - date_now.getTime()) / 1000;
        console.log(`Scheduled to create statistics : ${date_send.toLocaleString("ja-JP")}`)
        console.log(`Waiting ${wait_time} seconds for the scheduled time ...`)
        await new Promise(resolve => setTimeout(resolve, wait_time * 1000));
        console.log("Scheduled time has come!")
    }
    async wait_send_schedule() {
        if (this.debugging) return;

        const date_now = new Date();
        console.log(date_now.toLocaleString("ja-JP"))
        const date_send = new Date(date_now.getFullYear(), date_now.getMonth(), date_now.getDate(), 18, 0, 0, 0);
        const wait_time = (date_send.getTime() - date_now.getTime()) / 1000;
        console.log(`Scheduled to send statistics : ${date_send.toLocaleString("ja-JP")}`)
        console.log(`Waiting ${wait_time} seconds for the scheduled time ...`)
        await new Promise(resolve => setTimeout(resolve, wait_time * 1000));
        console.log("Scheduled time has come!")
    }

    async get_all_messages(channel: Discord.ThreadChannel): Promise<Discord.Message[]> {
        console.log("  Fetching all messages in " + channel.name)
        var messages: Discord.Message[] = []
        let lastMessageId = undefined
        // +1 represents the first message when the thread was created
        for (let i = 0; i < channel.messages.cache.size + 1; i += 10) {
            messages.push(...((await channel.messages.fetch({ limit: 10, before: lastMessageId })).map(m => m)))
            lastMessageId = messages[messages.length - 1].id
        }
        return messages
    }
    
    count_letters(messages: Discord.Message[]) {
        return messages.reduce((acc:number, message:Discord.Message) => acc + message.content.length, 0)
    }

    async create_statistics(): Promise<Record<string, Record<string, Record<string, Record<string, number>>>>>{
        console.log("Creating statistics ...")
        const channels = this.client.channels.cache.filter(channel => this.forumChannelIds.includes(channel.id)).map(c => c) as Discord.ForumChannel[]

        const data: Record<string, Record<string, Record<string, Record<string, number>>>> = {}

        for (const channel of channels) {
            const channelData: Record<string, Record<string, Record<string, number>>> = {}
            for (const [snowflake, thread] of channel.threads.cache) {
                const allMessages:Discord.Message[] = await this.get_all_messages(thread)
                const weekMessages = allMessages.filter(message => message.createdTimestamp > Date.now() - 7 * 24 * 60 * 60 * 1000)
                if (weekMessages.length === 0) {
                    continue
                }
                
                const threadData: Record < string, Record < string, number >> = {
                    counts: {
                        all: allMessages.length,
                        week: weekMessages.length
                    },
                    letters: {
                        all: this.count_letters(allMessages),
                        week: this.count_letters(weekMessages)
                    }
                }

                channelData[thread.url] = threadData
            }
            if (Object.keys(channelData).length > 0) {
                data[channel.url] = channelData
            }
        }

        return data
    }

    create_embed(data: Record<string, Record<string, Record<string, Record<string, number>>>>) {
        console.log("Creating Embed ...")
        const embed = new Discord.EmbedBuilder()
            .setTitle("📊 Forum Statistics 📊")
            .setColor("#0000ff")

        for (const [channelName, threads] of Object.entries(data)) {
            embed.addFields([{ name: channelName, value: " ", inline: false }]);
            for (const [threadName, threadData] of Object.entries(threads)) {
                let threadNameLabel = "・" + threadName + (threadData.counts.week == threadData.counts.all ? " 🆕" : "");
                let value = "‎"
                    + `　┣メッセージ数: ${threadData.counts.week}/${threadData.counts.all}\n`
                    + `　┗文字数: ${threadData.letters.week}/${threadData.letters.all}\n`
                embed.addFields({ name: threadNameLabel, value: value, inline: true });
            }
        }
        
        return embed
    }

    async send_embed(embed:Discord.EmbedBuilder) {
        const channel = await this.client.channels.cache.get(this.botchannelId) as Discord.BaseGuildTextChannel
        const content = fs.readFileSync("./MessageContent.txt").toString();
        const message = {content:content, embeds: [embed] }
        if (this.debugging) {
            // console.dir(message, { depth: null });
        }
        await channel.send(message);
    }
    
    run(debugging = false) {
        this.debugging = debugging;
        this.client.login(this.token);
    }
}

