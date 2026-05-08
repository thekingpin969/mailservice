import axios from 'axios'
import express from 'express'
const app = express()
const port = process.env.PORT || 3000

app.get('/', (req, res) => res.send('OK'))

const RETRY_INTERVAL = 5000
const MAX_RETRIES = 12

async function fetchEmails(auth, mailid) {
    return await axios.get(
        `https://x-box.in/api/users/me/mailboxes/${mailid}/messages`,
        {
            headers: {
                "X-Access-Token": auth,
                "Accept": "application/json",
                "Origin": "https://www.snapmail.in",
                "Referer": "https://www.snapmail.in/",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36"
            }
        }
    );
}

async function fetchEmailBody(auth, mailid, id) {
    const { data } = await axios.get(
        `https://x-box.in/api/users/me/mailboxes/${mailid}/messages/${id}`,
        {
            headers: {
                "X-Access-Token": auth,
                "Accept": "application/json",
                "Origin": "https://www.snapmail.in",
                "Referer": "https://www.snapmail.in/",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36"
            }
        }
    );
    return data
}

app.get('/getVerificationEmail', async (req, res) => {
    try {
        const { auth, mailboxId } = req.query
        console.log(auth, mailboxId)

        let latestEmail = null

        for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            console.log(`Attempt ${attempt}/${MAX_RETRIES}`)

            const response = await fetchEmails(auth, mailboxId)
            // console.log(response.data.results)
            const browserlessEmails = response.data.results
                .filter((e) => e.from.name == 'APIFRAME' && e.subject == 'APIFRAME | Confirm Your Signup')
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

            // console.log(browserlessEmails)
            // return 0
            if (browserlessEmails.length > 0) {
                latestEmail = browserlessEmails[0]
                // console.log(latestEmail.id)

                const emailBody = await fetchEmailBody(auth, mailboxId, latestEmail.id)
                // console.log(emailBody, emailBody.html[0])
                const match = emailBody.html?.[0].match(/<a\s+href="([^"]+)"[^>]*>Confirm Email<\/a>/)

                if (match) {
                    const verificationLink = match[1].replace(/&amp;/g, '&')
                    // console.log(verificationLink)
                    res.send({ success: true, link: verificationLink })
                    return
                }
            }

            if (attempt < MAX_RETRIES) {
                console.log(`Email not found, retrying in ${RETRY_INTERVAL}ms...`)
                await new Promise(resolve => setTimeout(resolve, RETRY_INTERVAL))
            }
        }

        res.send({ success: false, error: 'Email not received after maximum retries' })
    } catch (error) {
        console.error(error)
        res.status(500).send({ success: false, error: error.message })
    }

})

app.get('/newEmail', async (req, res) => {
    try {

        const { data } = await axios.post(
            "https://www.snapmail.in/api/user",
            null,
            {
                headers: {
                    "Accept": "application/json",
                    "Origin": "https://www.snapmail.in",
                    "Referer": "https://www.snapmail.in/",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36",
                    "Cookie": "react-resizable-panels:layout:mail=[40,60]"
                }
            }
        );
        console.log(data)
        res.send(data)
    } catch (error) {
        console.log(error)
        return res.sendStatus(500)
    }
})
app.listen(port, () => console.log(`Server running on port ${port}!`))