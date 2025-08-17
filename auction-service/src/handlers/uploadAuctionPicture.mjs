import {getAuctionById} from './getAuction.mjs'
import {uploadPictureToS3} from '../lib/uploadPictureToS3.mjs'
import {setAuctionPictureUrl} from '../lib/setAuctionPictureUrl.mjs'


export async function uploadAuctionPicture(event, context) {
    try {
        const {id} = event.pathParameters;
        const auction = await getAuctionById(id);
        const base64 = event.body.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64, 'base64');

        const pictureUrl = await uploadPictureToS3(`${auction.id}.jpg`, buffer);
        const updatedAuction = await setAuctionPictureUrl(auction.id, pictureUrl);

        return {
            statusCode: 200,
            body: JSON.stringify(updatedAuction)
        }
    } catch (error) {
        console.error(error)
        return {
            statusCode: 500,
            body: JSON.stringify({
                error: 'Could not upload picture'
            })
        }
    }

}

export const handler = uploadAuctionPicture