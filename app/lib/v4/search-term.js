// v4 searches match the CDP production service (waste-packaging-regulators-fe,
// certificatesOfCompliance/list/controller.js): a term of 1 or 2 characters,
// after trimming, is an error rather than a search.

var pageContent = require('../page-content')

var MIN_LENGTH = 3

module.exports = {
  // The error words, read on each use so an edit shows on the next page load.
  get minLengthText () {
    var searchWords = pageContent.pageContent('v4/includes/search/search-term')
    return searchWords.minLength
  },
  tooShort: function (term) {
    return term.length > 0 && term.length < MIN_LENGTH
  }
}
