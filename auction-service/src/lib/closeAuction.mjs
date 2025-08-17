import AWS from 'aws-sdk'

const dynamodb = new AWS.DynamoDB.DocumentClient()
const sqs = new AWS.SQS()

export async function closeAuction(auction) {
    const param = {
        TableName: process.env.AUCTION_TABLE_NAME,
        Key: {id: auction.id},
        UpdateExpression: 'set #status=:status',
        ExpressionAttributeValues: {
            ':status': 'CLOSED',
        },
        ExpressionAttributeNames: {
            '#status': 'status'
        }
    }
    await dynamodb.update(param).promise()

    const {title, seller, highestBid} = auction
    const {amount, bidder} = highestBid || {}

    if (!amount || amount === 0) {
        await sqs.sendMessage({
            QueueUrl: process.env.MAIL_QUEUE_URL,
            MessageBody: JSON.stringify({
                subject: 'Auction closed without bids',
                recipient: seller,
                body: `Your auction "${title}" has been closed without any bids.`
            })
        }).promise()
        return
    }

    const notifySeller = sqs.sendMessage({
        QueueUrl: process.env.MAIL_QUEUE_URL,
        MessageBody: JSON.stringify({
            subject: 'Your item has been sold',
            recipient: seller,
            body: `Your auction "${title}" has been closed with a winning bid of $${amount}. The winner is ${bidder}.`
        })
    }).promise()

    const notifyBidder = sqs.sendMessage({
        QueueUrl: process.env.MAIL_QUEUE_URL,
        MessageBody: JSON.stringify({
            subject: 'You won an auction',
            recipient: bidder,
            body: `Congratulations! You won the auction for "${title}" with a bid of $${amount}.`
        })
    }).promise()

    return Promise.all([notifySeller, notifyBidder])
}