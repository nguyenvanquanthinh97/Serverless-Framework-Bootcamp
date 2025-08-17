import AWS from 'aws-sdk'
import jwt from 'jsonwebtoken'
import {v4 as uuid} from 'uuid'
import axios from 'axios'

const dynamodb = new AWS.DynamoDB.DocumentClient()

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const STATE_SECRET = process.env.STATE_SECRET;

const getRedirectUri = (event) => {
    const host = event.headers.Host || event.headers.host;
    const protocol = event.headers['X-Forwarded-Proto'] || 'https';
    const stage = event.requestContext.stage;

    return `${protocol}://${host}/${stage}/auth/google/callback`;
}

export async function googleLogin(event) {
    const state = jwt.sign({value: uuid()}, STATE_SECRET, {
        expiresIn: '5m'
    });
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
      `response_type=code&` +
      `client_id=${CLIENT_ID}&` +
      `redirect_uri=${getRedirectUri(event)}&` +
      `scope=openid email profile&` +
      `state=${state}`;

    console.log('Redirecting to Google OAuth:', authUrl);

    return {
        statusCode: 302,
        headers: {
            Location: authUrl
        }
    }
}

export async function googleLoginCallback(event, context) {
    const query = event.queryStringParameters || {};
    const code = query.code;
    const returnedState = query.state

    jwt.verify(returnedState, STATE_SECRET)

    const tokenResponse = await axios.post('https://oauth2.googleapis.com/token', new URLSearchParams({
        code: code,
        client_id: CLIENT_ID,
        redirect_uri: getRedirectUri(event),
        grant_type: 'authorization_code',
        client_secret: CLIENT_SECRET
    }), {
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        }
    });
    const tokenData = tokenResponse.data;

    const userInfoResponse = await axios.get('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: {
            Authorization: `Bearer ${tokenData.access_token}`
        }
    });

    const userInfo = userInfoResponse.data;

    const user = {
        id: uuid(),
        email: userInfo.email,
        name: userInfo.name,
        picture: userInfo.picture,
    };

    try {
        await dynamodb.put({
            TableName: process.env.USER_TABLE_NAME,
            Item: user,
        }).promise()
    } catch (error) {
        console.error(error)
        throw new createError.InternalServerError(error)
    }

    const access_token = jwt.sign({userId: user.id, email: user.email}, process.env.JWT_SECRET, {
        expiresIn: '30d'
    });

    return {
        statusCode: 200,
        body: JSON.stringify({
            message: 'Login successful',
            user: {
                id: userInfo.sub,
                email: userInfo.email,
                name: userInfo.name,
                picture: userInfo.picture
            },
            access_token
        })
    }
}