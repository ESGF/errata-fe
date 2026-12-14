import * as APP         from  '../shared/application.js';
import * as CONSTANTS   from  '../shared/constants.js';
import * as STATE       from  './state.js';

// Event handler: errata:save:dispatch.
APP.on("errata:save:dispatch", () => {
    const eventNamespace = "errata:save:dispatch";
    const payload = STATE.issue.encode();
    refreshUserState();
    let url = CONSTANTS.URLS.API_BASE_URL;
    if (STATE.user.isAuthenticated) {
        url += STATE.issue.isNew ? CONSTANTS.URLS.API_PUBLICATION_CREATE : CONSTANTS.URLS.API_PUBLICATION_UPDATE;
    } else {
        url += STATE.issue.isNew ? CONSTANTS.URLS.API_PUBLICATION_PROPOSE : CONSTANTS.URLS.API_PUBLICATION_UPDATE;
    }

    dispatchPost(url, payload, eventNamespace);
});

// Event handler: errata:moderate:accept.
APP.on("errata:moderate", (moderation_status) => {
    const eventNamespace = "errata:moderate:dispatch";
    const payload = {
        uid: STATE.issue.uid,
        moderation_status: moderation_status
    };
    const url = CONSTANTS.URLS.API_BASE_URL + CONSTANTS.URLS.API_PUBLICATION_MODERATE;

    dispatchPost(url, payload, eventNamespace);
});

// Utility fn: Re-reads oauth credentials prior to dispatch. Guarded so a stale
// cached module graph without the refresh method cannot crash the page.
const refreshUserState = () => {
    if (typeof STATE.user.refresh === 'function') {
        STATE.user.refresh();
    }
};

// Utility fn: Dispatches an HTTP POST to API server.
const dispatchPost = (url, payload, eventNamespace) => {
    refreshUserState();
    APP.trigger(`${eventNamespace}:starts`);

    let headers = {
        "Content-Type": 'application/json; charset=UTF-8',
        "X-XSRFToken": Cookies.get('_xsrf')
    };
    if (STATE.user.isAuthenticated) {
        headers = {            
            "Authorization": STATE.user.oauthCredentials,
            ...headers
        };
    }

    $.ajax({
        method: "POST",
        url: url,
        data: JSON.stringify(payload),
        // dataType: 'json',
        headers: headers
    })
    .done(() => {
        APP.trigger(`${eventNamespace}:success`, payload);
    })
    .fail((response) => {
        APP.trigger(`${eventNamespace}:error`, response);
    });
};
