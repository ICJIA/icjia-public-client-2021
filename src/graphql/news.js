/* eslint-disable graphql/template-strings */
import { gql } from "@/gql-client";

const GET_ALL_NEWS_QUERY = gql`
  query news {
    posts(sort: "publishedAt:desc") {
      id: documentId
      title
      slug
      summary
      dateOverride
      category
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      tags {
        title
        slug
      }
      splash {
        caption
        alternativeText
        url
        formats
      }
    }
  }
`;

const GET_ALL_PRESS_QUERY = gql`
  query press {
    posts(
      sort: "publishedAt:desc"
      filters: {
        or: [
          { category: { contains: "pressRelease" } }
          { category: { contains: "mediaAdvisory" } }
        ]
      }
    ) {
      id: documentId
      title
      slug
      summary
      dateOverride
      category
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      attachments {
        updated_at: updatedAt
        created_at: createdAt
        size
        name
        ext
        url
      }
      tags {
        title
        slug
      }
      splash {
        caption
        alternativeText
        url
        formats
      }
    }
  }
`;

const GET_SINGLE_POST_QUERY = gql`
  query post($slug: String!) {
    posts(filters: { slug: { eq: $slug } }) {
      id: documentId
      title
      slug
      summary
      showTOC
      body
      dateOverride
      created_at: createdAt
      updated_at: updatedAt
      hideSplash
      category
      published_at: publishedAt
      attachmentLabel
      attachments {
        updated_at: updatedAt
        created_at: createdAt
        size
        name
        ext
        url
      }
      meetings {
        title
        slug
      }
      grants {
        title
        slug
      }
      programs {
        title
        slug
      }
      posts {
        title
        slug
      }
      biographies {
        title: fullName
        slug
      }
      events {
        title: name
        slug
      }
      tags(sort: "title:asc") {
        title
        slug
      }
      splash {
        caption
        alternativeText
        url
        formats
      }
    }
  }
`;

export { GET_ALL_NEWS_QUERY, GET_SINGLE_POST_QUERY, GET_ALL_PRESS_QUERY };
