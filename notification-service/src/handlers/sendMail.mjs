import AWS from 'aws-sdk';

const ses = new AWS.SES({region: 'ap-southeast-1'})

export const sendMail = async (event) => {
  const record = event.Records[0];
  console.log('Received event:', event);

  const email  = JSON.parse(record.body);
  const {body, subject, recipient} = email;

  const params = {
    Source: 'thinh.nvq.js220597@gmail.com',
    Destination: {
      ToAddresses: [recipient],
    },
    Message: {
      Subject: {
        Data: subject,
      },
      Body: {
        Text: {
          Data: body,
        }
      }
    }
  }

  try {
    const result = await ses.sendEmail(params).promise();
    console.log('Email sent successfully:', result);
    return result
  } catch (error) {
    console.log('Error sending email:', error);
  }
};
