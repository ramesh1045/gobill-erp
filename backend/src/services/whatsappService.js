exports.sendWhatsApp = async (data) => {

    try {

        console.log(
            'WHATSAPP NOTIFICATION'
        );

        console.log({

            phone:
                data.recipient_phone,

            message:
                data.message

        });

        return {

            success: true,

            message:
                'WhatsApp notification sent successfully'

        };

    } catch (error) {

        console.error(
            'WhatsApp service error:',
            error
        );

        return {

            success: false,

            error:
                error.message

        };

    }

};