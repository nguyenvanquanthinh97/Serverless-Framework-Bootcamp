import jwt from 'jsonwebtoken';

const generatePolicy = (email, methodArn) => {
    const apiGatewayWildcard = methodArn.split('/', 2).join('/') + '/*'

    return {
        principalId: email,
        policyDocument: {
            Version: '2012-10-17',
            Statement: [
                {
                    Action: 'execute-api:Invoke',
                    Effect: 'Allow',
                    Resource: apiGatewayWildcard,
                },
            ],
        },
    }
}

export const authorizer = async (event, context) => {
    if (!event.authorizationToken) {
        throw new Error('Unauthorized')
    }
    const token = event.authorizationToken.replace('Bearer ', '')

    try {
        const claims = jwt.verify(token, process.env.JWT_SECRET)
        const email = claims.email
        const policy = generatePolicy(email, event.methodArn)
        return {
            ...policy,
            context: claims
        }
    } catch (error) {
        console.error('Error verifying token:', error)
        throw new Error('Unauthorized')
    }
}
