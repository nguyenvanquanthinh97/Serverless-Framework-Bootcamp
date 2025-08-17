import AWS from 'aws-sdk'
import createError from 'http-errors'
import validator from '@middy/validator'
import { transpileSchema } from '@middy/validator/transpile'

import commonMiddleware from '../lib/commonMiddleware.mjs';
import getAuctionSchema from '../lib/schema/getAuctionsSchema.mjs'

const dynamodb = new AWS.DynamoDB.DocumentClient()

async function getAuctions(event, context) {
  const { status } = event.queryStringParameters
  let auctions;

  const param = {
    TableName: process.env.AUCTION_TABLE_NAME,
    IndexName: "statusAndEndingAt",
    KeyConditionExpression: '#status=:status',
    ExpressionAttributeValues: {
      ':status': status,
    },
    ExpressionAttributeNames: {
      '#status': 'status'
    }
  }

  try {
    const result = await dynamodb.query(param).promise()
    auctions = result.Items
  } catch (error) {
    console.error(error)
    throw new createError.InternalServerError(error)
  }

  return {
    statusCode: 200,
    body: JSON.stringify(auctions),
  };
}

export const handler = commonMiddleware(getAuctions)
  .use(validator({
    eventSchema: transpileSchema(getAuctionSchema, {
      useDefaults: true,
      strict: false
    })
  }))
