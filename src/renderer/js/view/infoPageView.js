export const infoPageView = {

    init() {
        this.appVersion = document.getElementById('app-version');
        this.githubLink = document.getElementById('github-link');
    },

    setAppVersion(version) {
        this.appVersion.textContent = version;
    },

    setPageTitle(title) {
        document.title = title;
    },

    onGithubClick(handler) {
        this.githubLink.addEventListener('click', () => handler());
    },
};
