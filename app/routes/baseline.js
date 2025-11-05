const govukPrototypeKit = require('govuk-prototype-kit')
const router = govukPrototypeKit.requests.setupRouter('/baseline')

const version = 'baseline'

router.get('/test2', function(request, response) {
    response.send('test2')
})