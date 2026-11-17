// v4 searches match the CDP production service (waste-packaging-regulators-fe,
// certificatesOfCompliance/list/controller.js): a term of 1 or 2 characters,
// after trimming, is an error rather than a search.

var MIN_LENGTH = 3

module.exports = {
  minLengthText: 'Enter at least 3 characters',
  tooShort: function (term) {
    return term.length > 0 && term.length < MIN_LENGTH
  }
}
